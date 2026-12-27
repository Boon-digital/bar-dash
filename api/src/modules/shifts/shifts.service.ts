import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm'
import {
  can,
  canBePlanned,
  company,
  positions,
  shifts,
  users,
  type DraftInput,
  type EmailResult,
  type PublishInput,
  type Shift,
  type ShiftInput,
  type ShiftPeriod,
} from '@bardash/shared'
import { db, type Tx } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'
import type { DbUser } from '../users/users.service.ts'
import { emailWeeks } from './shift-emails.ts'
import { newsAboutChange, newsAboutPublish } from './shift-news.ts'
import { selectShifts, startsBetween } from './shift-query.ts'

export function listShifts({ from, to }: ShiftPeriod, currentUser: DbUser): Promise<Shift[]> {
  const seesDrafts = can(currentUser.role, 'roster.manage')

  return selectShifts(db)
    .where(and(seesDrafts ? ne(shifts.status, 'cancelled') : eq(shifts.status, 'published'), startsBetween(from, to)))
    .orderBy(asc(shifts.startsAt), asc(users.name))
}

// Overlapping shifts are allowed: the roster only warns
export async function addShift(input: ShiftInput, createdBy: string, emailTo: string[]): Promise<Shift & EmailResult> {
  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(shifts)
      .values(await toNewRow(tx, input, createdBy))
      .returning({ id: shifts.id })

    return getShift(tx, row!.id)
  })
  const notSentTo = await emailAbout(null, created, emailTo, createdBy)

  return { ...created, notSentTo }
}

export async function addDrafts(inputs: DraftInput[], createdBy: string): Promise<{ added: number }> {
  const added = await db.transaction(async (tx) => {
    const rows = []

    for (const input of inputs) rows.push(await toNewRow(tx, { ...input, status: 'draft' }, createdBy))

    if (rows.length === 0) return []

    return tx
      .insert(shifts)
      .values(rows)
      .returning({ id: shifts.id })
  })

  return { added: added.length }
}

export async function updateShift(
  id: string,
  input: ShiftInput,
  emailTo: string[],
  sentBy: string,
): Promise<Shift & EmailResult> {
  const { before, after } = await db.transaction(async (tx) => {
    const shift = await findShift(tx, id)
    const old = await getShift(tx, id)
    const moments = await toMoments(tx, input)

    // Published can't become a draft again: delete it to cancel
    if (shift.status === 'published' && input.status === 'draft') {
      throw new AppError('VALIDATION_ERROR', 'A published shift cannot become a draft again')
    }

    if (isOver(shift)) {
      if (!onlyNotesChange(shift, input, moments)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')
    } else {
      if (isOver(moments)) throw new AppError('SHIFT_IN_PAST', 'You cannot move a shift to the past')

      if (input.userId !== shift.userId) await checkPerson(tx, input.userId)

      if (input.positionId !== shift.positionId) await checkPosition(tx, input.positionId)
    }

    const publishedAt = shift.status === 'draft' && input.status === 'published' ? new Date() : shift.publishedAt
    await tx
      .update(shifts)
      .set({ ...toRow(input), ...moments, publishedAt })
      .where(eq(shifts.id, id))

    return { before: old, after: await getShift(tx, id) }
  })
  const notSentTo = await emailAbout(before, after, emailTo, sentBy)

  return { ...after, notSentTo }
}

// A draft is deleted, a published shift becomes cancelled
export async function removeShift(id: string, email: boolean, sentBy: string): Promise<EmailResult> {
  const removed = await db.transaction(async (tx) => {
    const shift = await findShift(tx, id)

    if (isOver(shift)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')

    const old = await getShift(tx, id)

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

    return old
  })
  const notSentTo = await emailAbout(removed, null, email ? [removed.person.id] : [], sentBy)

  return { notSentTo }
}

// Also publishes shifts that are over
export async function publishShifts(
  { from, to, email }: PublishInput,
  sentBy: string,
): Promise<{ published: number } & EmailResult> {
  const published = await db.transaction(async (tx) => {
    const drafts = await selectShifts(tx).where(and(eq(shifts.status, 'draft'), startsBetween(from, to)))

    if (drafts.length === 0) return []

    const draftIds = drafts.map((draft) => draft.id)
    // status = 'draft' again: someone else may have published or deleted one in the meantime
    const rows = await tx
      .update(shifts)
      .set({ status: 'published', publishedAt: new Date() })
      .where(and(inArray(shifts.id, draftIds), eq(shifts.status, 'draft')))
      .returning({ id: shifts.id })
    const publishedIds = rows.map((row) => row.id)

    return selectShifts(tx).where(inArray(shifts.id, publishedIds))
  })
  const notSentTo = email ? await emailWeeks(newsAboutPublish(published), 'publish', sentBy) : []

  return { published: published.length, notSentTo }
}

// ---------- Helpers ----------

// Only what the staff can see counts: a draft is the same as no shift
function emailAbout(before: Shift | null, after: Shift | null, emailTo: string[], sentBy: string) {
  const seen = (shift: Shift | null) => (shift?.status === 'published' ? shift : null)
  const news = newsAboutChange(seen(before), seen(after)).filter((item) => emailTo.includes(item.userId))

  return emailWeeks(news, 'change', sentBy)
}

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
    .where(and(eq(shifts.id, id), ne(shifts.status, 'cancelled')))
    .for('update')

  if (!shift) throw new AppError('NOT_FOUND', 'Shift not found')

  return shift
}

function toRow({ userId, positionId, status, notes }: ShiftInput) {
  return { userId, positionId, status, notes }
}

async function toNewRow(tx: Tx, input: ShiftInput, createdBy: string) {
  const moments = await toMoments(tx, input)

  if (isOver(moments)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')

  await checkPerson(tx, input.userId)
  await checkPosition(tx, input.positionId)

  return { ...toRow(input), ...moments, createdBy, publishedAt: input.status === 'published' ? new Date() : null }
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
