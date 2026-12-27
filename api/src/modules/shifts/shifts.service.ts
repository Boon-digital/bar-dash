import { and, asc, eq, sql } from 'drizzle-orm'
import {
  can,
  canBePlanned,
  company,
  positions,
  publishedWeeks,
  shifts,
  users,
  weekOf,
  type Shift,
  type ShiftInput,
  type ShiftPeriod,
} from '@bardash/shared'
import { db, type Tx } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'
import type { DbUser } from '../users/users.service.ts'
import { isPublished, notCancelled, selectShifts, startsBetween } from './shift-query.ts'

export function listShifts({ from, to }: ShiftPeriod, currentUser: DbUser): Promise<Shift[]> {
  const seesDrafts = can(currentUser.role, 'roster.manage')

  return selectShifts(db)
    .where(and(notCancelled, seesDrafts ? undefined : isPublished, startsBetween(from, to)))
    .orderBy(asc(shifts.startsAt), asc(users.name))
}

// Overlapping shifts are allowed: the roster only warns
export function addShift(input: ShiftInput, createdBy: string): Promise<Shift> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(shifts)
      .values(await toNewRow(tx, input, createdBy))
      .returning({ id: shifts.id })

    return getShift(tx, row!.id)
  })
}

// All of them, or none when one is wrong
export async function addShifts(inputs: ShiftInput[], createdBy: string): Promise<{ added: number }> {
  const added = await db.transaction(async (tx) => {
    const rows = []

    for (const input of inputs) rows.push(await toNewRow(tx, input, createdBy))

    if (rows.length === 0) return []

    return tx
      .insert(shifts)
      .values(rows)
      .returning({ id: shifts.id })
  })

  return { added: added.length }
}

export function updateShift(id: string, input: ShiftInput): Promise<Shift> {
  return db.transaction(async (tx) => {
    const shift = await findShift(tx, id)
    const moments = await toMoments(tx, input)

    if (isOver(shift)) {
      if (!onlyNotesChange(shift, input, moments)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')
    } else {
      if (isOver(moments)) throw new AppError('SHIFT_IN_PAST', 'You cannot move a shift to the past')

      if (input.userId !== shift.userId) await checkPerson(tx, input.userId)

      if (input.positionId !== shift.positionId) await checkPosition(tx, input.positionId)
    }

    await tx
      .update(shifts)
      .set({ ...toRow(input), ...moments })
      .where(eq(shifts.id, id))

    return getShift(tx, id)
  })
}

// A draft is deleted, a published shift becomes cancelled: the staff have seen it
export async function removeShift(id: string): Promise<void> {
  await db.transaction(async (tx) => {
    const shift = await findShift(tx, id)

    if (isOver(shift)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')

    const { status } = await getShift(tx, id)

    if (status === 'draft') {
      await tx
        .delete(shifts)
        .where(eq(shifts.id, id))
    } else {
      await tx
        .update(shifts)
        .set({ cancelledAt: new Date() })
        .where(eq(shifts.id, id))
    }
  })
}

// From now on staff see every shift of this week, also new ones. There is no way back, and twice is fine
export async function publishWeek(day: string, publishedBy: string): Promise<void> {
  await db
    .insert(publishedWeeks)
    .values({ weekStart: weekOf(day)[0]!, publishedBy })
    .onConflictDoNothing()
}

// ---------- Helpers ----------

type DbShift = typeof shifts.$inferSelect
type Moments = Pick<DbShift, 'startsAt' | 'endsAt'>

async function getShift(tx: Tx, id: string): Promise<Shift> {
  const [shift] = await selectShifts(tx).where(eq(shifts.id, id))

  return shift!
}

// for('update'): locks the row until the transaction ends
async function findShift(tx: Tx, id: string) {
  const [shift] = await tx
    .select()
    .from(shifts)
    .where(and(eq(shifts.id, id), notCancelled))
    .for('update')

  if (!shift) throw new AppError('NOT_FOUND', 'Shift not found')

  return shift
}

function toRow({ userId, positionId, notes }: ShiftInput) {
  return { userId, positionId, notes }
}

async function toNewRow(tx: Tx, input: ShiftInput, createdBy: string) {
  const moments = await toMoments(tx, input)

  if (isOver(moments)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')

  await checkPerson(tx, input.userId)
  await checkPosition(tx, input.positionId)

  return { ...toRow(input), ...moments, createdBy }
}

// Date and time on the bar's clock → exact moment
export async function toMoments(
  tx: Tx,
  { date, startTime, endTime }: Pick<ShiftInput, 'date' | 'startTime' | 'endTime'>,
): Promise<Moments> {
  // Until 02:00 is the next day
  const extraDays = endTime < startTime ? 1 : 0
  const [moments] = await tx
    .select({
      startsAt: sql`(${date}::date + ${startTime}::time) at time zone ${company.timezone}`.mapWith(shifts.startsAt),
      endsAt: sql`(${date}::date + ${extraDays}::int + ${endTime}::time) at time zone ${company.timezone}`.mapWith(
        shifts.endsAt,
      ),
    })
    .from(company)

  return moments!
}

// A shift that is busy now is not over yet
function isOver({ endsAt }: Moments) {
  return endsAt <= new Date()
}

function onlyNotesChange(shift: DbShift, input: ShiftInput, { startsAt, endsAt }: Moments) {
  return (
    input.userId === shift.userId &&
    input.positionId === shift.positionId &&
    startsAt.getTime() === shift.startsAt.getTime() &&
    endsAt.getTime() === shift.endsAt.getTime()
  )
}

async function checkPerson(tx: Tx, userId: string) {
  const [person] = await tx
    .select({ role: users.role })
    .from(users)
    .where(and(eq(users.id, userId), notDeleted(users)))

  if (!person || !canBePlanned(person.role)) throw new AppError('NOT_FOUND', 'User not found')
}

async function checkPosition(tx: Tx, positionId: string) {
  const [position] = await tx
    .select({ id: positions.id })
    .from(positions)
    .where(and(eq(positions.id, positionId), notDeleted(positions)))

  if (!position) throw new AppError('NOT_FOUND', 'Position not found')
}
