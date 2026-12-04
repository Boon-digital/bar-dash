import { and, asc, eq, gt, gte, lt, ne, sql } from 'drizzle-orm'
import {
  can,
  canBePlanned,
  company,
  positions,
  shifts,
  users,
  type Shift,
  type ShiftInput,
  type ShiftPeriod,
} from '@bardash/shared'
import { db, type Db, type DbUser, type Tx } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'

// The database has exact moments, people use the clock of the bar. Postgres translates between the two,
// because it knows when summer time starts and ends
const startOnClock = sql`${shifts.startsAt} at time zone ${company.timezone}`
const endOnClock = sql`${shifts.endsAt} at time zone ${company.timezone}`

// Only these fields go to the browser
const fields = {
  id: shifts.id,
  person: { id: users.id, name: users.name },
  position: { id: positions.id, name: positions.name, color: positions.color },
  date: sql<string>`to_char(${startOnClock}, 'YYYY-MM-DD')`,
  startTime: sql<string>`to_char(${startOnClock}, 'HH24:MI')`,
  endTime: sql<string>`to_char(${endOnClock}, 'HH24:MI')`,
  status: shifts.status,
  notes: shifts.notes,
}

// No notDeleted for the person and the position: an old shift still shows who worked, also when they left.
// The company has exactly one row, so the cross join only adds its timezone
function selectShifts(from: Db) {
  return from
    .select(fields)
    .from(shifts)
    .innerJoin(users, eq(users.id, shifts.userId))
    .innerJoin(positions, eq(positions.id, shifts.positionId))
    .crossJoin(company)
}

// The shifts that start on these days
export function listShifts({ from, to }: ShiftPeriod, currentUser: DbUser): Promise<Shift[]> {
  const seesDrafts = can(currentUser.role, 'roster.manage')

  return selectShifts(db)
    .where(
      and(
        seesDrafts ? ne(shifts.status, 'cancelled') : eq(shifts.status, 'published'),
        gte(shifts.startsAt, sql`${from}::timestamp at time zone ${company.timezone}`),
        // Before midnight at the end of the last day
        lt(shifts.startsAt, sql`(${to}::date + 1)::timestamp at time zone ${company.timezone}`),
      ),
    )
    .orderBy(asc(shifts.startsAt), asc(users.name))
}

export function addShift(input: ShiftInput, createdBy: string): Promise<Shift> {
  return db.transaction(async (tx) => {
    const moments = await toMoments(tx, input)

    if (isOver(moments)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')

    await checkPerson(tx, input.userId)
    await checkPosition(tx, input.positionId)
    await checkIsFree(tx, input.userId, moments)
    const [created] = await tx
      .insert(shifts)
      .values({ ...toRow(input), ...moments, createdBy })
      .returning({ id: shifts.id })

    return getShift(tx, created!.id)
  })
}

export function updateShift(id: string, input: ShiftInput): Promise<Shift> {
  return db.transaction(async (tx) => {
    const shift = await findShift(tx, id)
    const moments = await toMoments(tx, input)

    if (isOver(shift)) {
      if (!onlyNotesChange(shift, input, moments)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')
    } else {
      if (isOver(moments)) throw new AppError('SHIFT_IN_PAST', 'You cannot move a shift to the past')

      // A shift keeps its person and position when those are removed. You only can't pick them again
      if (input.userId !== shift.userId) await checkPerson(tx, input.userId)

      if (input.positionId !== shift.positionId) await checkPosition(tx, input.positionId)

      await checkIsFree(tx, input.userId, moments, id)
    }

    await tx
      .update(shifts)
      .set({ ...toRow(input), ...moments })
      .where(eq(shifts.id, id))

    return getShift(tx, id)
  })
}

// A draft is really gone: nobody but the managers ever saw it. A published one stays in the database as cancelled
export async function removeShift(id: string) {
  await db.transaction(async (tx) => {
    const shift = await findShift(tx, id)

    if (isOver(shift)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')

    if (shift.status === 'draft') {
      await tx
        .delete(shifts)
        .where(eq(shifts.id, id))
    } else {
      await tx
        .update(shifts)
        .set({ status: 'cancelled' })
        .where(eq(shifts.id, id))
    }
  })
}

// ---------- Helpers ----------

type DbShift = typeof shifts.$inferSelect
type Moments = Pick<DbShift, 'startsAt' | 'endsAt'>

async function getShift(tx: Tx, id: string): Promise<Shift> {
  const [shift] = await selectShifts(tx).where(eq(shifts.id, id))

  return shift!
}

// The row itself, to change it. for('update'): someone else who changes this shift waits until we are done
async function findShift(tx: Tx, id: string) {
  const [shift] = await tx
    .select()
    .from(shifts)
    .where(and(eq(shifts.id, id), ne(shifts.status, 'cancelled')))
    .for('update')

  if (!shift) throw new AppError('NOT_FOUND', 'Shift not found')

  return shift
}

// The fields you can save as they are. The date and times become moments first
function toRow({ userId, positionId, status, notes }: ShiftInput) {
  return { userId, positionId, status, notes }
}

// "2026-12-04" and "18:00" on the clock of the bar become an exact moment
async function toMoments(tx: Tx, { date, startTime, endTime }: ShiftInput): Promise<Moments> {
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

// A shift that is busy now is not over yet, so you can still change it
function isOver({ endsAt }: Moments) {
  return endsAt <= new Date()
}

function onlyNotesChange(shift: DbShift, input: ShiftInput, { startsAt, endsAt }: Moments) {
  return (
    input.userId === shift.userId &&
    input.positionId === shift.positionId &&
    input.status === shift.status &&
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

// Nobody can be in two places. Until 18:00 and then from 18:00 is fine.
// `id` is the shift you are changing: that one can't be in its own way
async function checkIsFree(tx: Tx, userId: string, { startsAt, endsAt }: Moments, id?: string) {
  // Two managers who plan the same person at the same moment go one after the other,
  // so the second one sees the shift of the first one. 'no key update' is a lighter lock than 'update':
  // others can still save a row that points to this person, e.g. as createdBy
  await tx
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .for('no key update')
  // Two shifts overlap when each one starts before the other one ends
  const [other] = await tx
    .select({ id: shifts.id })
    .from(shifts)
    .where(
      and(
        eq(shifts.userId, userId),
        ne(shifts.status, 'cancelled'),
        lt(shifts.startsAt, endsAt),
        gt(shifts.endsAt, startsAt),
        id ? ne(shifts.id, id) : undefined,
      ),
    )
    .limit(1)

  if (other) throw new AppError('SHIFT_OVERLAP', 'This person already has a shift at this time')
}
