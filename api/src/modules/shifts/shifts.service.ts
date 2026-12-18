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
import { db, type DbUser, type Tx } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'
import { emailWeeks } from './shift-emails.ts'
import { newsAboutChange, newsAboutPublish } from './shift-news.ts'
import { selectShifts, startsBetween } from './shift-query.ts'

// The shifts that start on these days
export function listShifts({ from, to }: ShiftPeriod, currentUser: DbUser): Promise<Shift[]> {
  const seesDrafts = can(currentUser.role, 'roster.manage')

  return selectShifts(db)
    .where(and(seesDrafts ? ne(shifts.status, 'cancelled') : eq(shifts.status, 'published'), startsBetween(from, to)))
    .orderBy(asc(shifts.startsAt), asc(users.name))
}

// Two shifts of one person at the same time are allowed, like a shift when someone is not available:
// the roster shows a warning, and the manager decides.
// emailTo: who gets an email. Only counts when you publish it right away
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

// Many drafts at once, for Copy last week. All are saved, or none when one of them is wrong.
// The browser already left out the ones with a warning. Nobody gets an email: staff don't see a draft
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

// Live right away, also when it is published (173). emailTo: who gets an email about it, see shiftEmailSchema
export async function updateShift(
  id: string,
  input: ShiftInput,
  emailTo: string[],
  sentBy: string,
): Promise<Shift & EmailResult> {
  const { before, after } = await db.transaction(async (tx) => {
    const shift = await findShift(tx, id)
    // What the staff saw until now
    const old = await getShift(tx, id)
    const moments = await toMoments(tx, input)

    // The staff have seen it, so it can't silently disappear. You can delete it: then it becomes cancelled
    if (shift.status === 'published' && input.status === 'draft') {
      throw new AppError('VALIDATION_ERROR', 'A published shift cannot become a draft again')
    }

    if (isOver(shift)) {
      if (!onlyNotesChange(shift, input, moments)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')
    } else {
      if (isOver(moments)) throw new AppError('SHIFT_IN_PAST', 'You cannot move a shift to the past')

      // A shift keeps its person and position when those are removed. You only can't pick them again
      if (input.userId !== shift.userId) await checkPerson(tx, input.userId)

      if (input.positionId !== shift.positionId) await checkPosition(tx, input.positionId)
    }

    // The first time the staff can see it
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

// A draft is really gone: nobody but the managers ever saw it. A published one stays in the database as cancelled,
// and the person can get an email that it is cancelled (85)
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

// Publishes all drafts that start on these days, also the ones that are over: then the week is done (175).
// Everyone with a newly published shift can get one email with their whole week (176)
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

// After a change: the email to the people in emailTo whose week really changed. Only what the staff can see
// counts, so a draft is the same as no shift at all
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

// A new shift as a row for the database. Refuses one that is over, and a person or position that is removed
async function toNewRow(tx: Tx, input: ShiftInput, createdBy: string) {
  const moments = await toMoments(tx, input)

  if (isOver(moments)) throw new AppError('SHIFT_IN_PAST', 'This shift is in the past')

  await checkPerson(tx, input.userId)
  await checkPosition(tx, input.positionId)

  return { ...toRow(input), ...moments, createdBy, publishedAt: input.status === 'published' ? new Date() : null }
}

// "2026-12-04" and "18:00" on the clock of the bar become an exact moment. Also used by scripts/db-seed.ts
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
