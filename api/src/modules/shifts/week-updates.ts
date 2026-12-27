import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import {
  addDays,
  company,
  emailLogs,
  nowIn,
  publishedWeeks,
  toldWeeks,
  users,
  weekOf,
  type Shift,
  type ShiftChange,
  type ToldShift,
  type WeekStatus,
} from '@bardash/shared'
import { db } from '../../db/index.ts'
import { env } from '../../lib/env.ts'
import { AppError } from '../../lib/errors.ts'
import { mailer } from '../../lib/mailer.ts'
import { notDeleted } from '../../lib/soft-delete.ts'
import { changesBetween } from './shift-changes.ts'
import { isPublished, notCancelled, selectShifts, startsBetween } from './shift-query.ts'
import { weekEmail, type EmailLine } from './week-email.ts'

// Everything about telling people their roster. The rest of the app only saves shifts:
// who needs an email follows from comparing their week with their last email

// Is the week of `day` published, and who has to hear something about it, sorted by name
export async function getWeekStatus(day: string): Promise<WeekStatus> {
  const weekStart = weekOf(day)[0]!
  const [publishedWeek] = await db
    .select()
    .from(publishedWeeks)
    .where(eq(publishedWeeks.weekStart, weekStart))
  const { updates } = await findUpdates(weekStart)

  return {
    isPublished: publishedWeek !== undefined,
    updates: updates.map(({ person, changes }) => ({ person: { id: person.id, name: person.name }, changes })),
  }
}

// Emails everyone in the updates of getWeekStatus. When sending fails nobody counts as told, so you can try again
export async function sendUpdates(day: string, sentBy: string): Promise<{ sent: number }> {
  const weekStart = weekOf(day)[0]!
  const { updates, companyName } = await findUpdates(weekStart)

  if (updates.length === 0) return { sent: 0 }

  const mails = updates.map(({ person, isFirst, current, changes }) => ({
    to: person.email,
    ...weekEmail({
      language: person.language ?? 'nl',
      name: person.name,
      company: companyName,
      isFirst,
      day: weekStart,
      lines: toLines(current, changes),
      link: `${env.APP_URL}/roster?date=${weekStart}`,
    }),
  }))
  const logs = updates.map(({ person }, index) => ({
    userId: person.id,
    toAddress: mails[index]!.to,
    weekStart,
    subject: mails[index]!.subject,
    body: mails[index]!.text,
    sentBy,
  }))

  let resendIds: string[]

  // All in one batch: it all goes out, or nothing does
  try {
    resendIds = await mailer.send(mails)
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Sending failed'
    await db
      .insert(emailLogs)
      .values(logs.map((log) => ({ ...log, error })))

    throw new AppError('EMAIL_NOT_SENT', 'Sending the roster emails failed', undefined, { cause: err })
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(emailLogs)
      .values(logs.map((log, index) => ({ ...log, resendId: resendIds[index] })))
    // The shifts that were in the email, not the ones of this moment
    await tx
      .insert(toldWeeks)
      .values(updates.map(({ person, current }) => ({ userId: person.id, weekStart, shifts: current })))
      .onConflictDoUpdate({
        target: [toldWeeks.userId, toldWeeks.weekStart],
        set: { shifts: sql`excluded.shifts`, toldAt: sql`now()` },
      })
  })

  return { sent: updates.length }
}

// ---------- Helpers ----------

async function findUpdates(weekStart: string) {
  const [bar] = await db
    .select({ name: company.name, timezone: company.timezone })
    .from(company)
  const now = nowIn(bar!.timezone)
  const published = await selectShifts(db).where(
    and(notCancelled, isPublished, startsBetween(weekStart, addDays(weekStart, 6))),
  )
  const told = await db
    .select()
    .from(toldWeeks)
    .where(eq(toldWeeks.weekStart, weekStart))
  // Also someone who has no shifts left this week
  const userIds = [...published.map((shift) => shift.person.id), ...told.map((week) => week.userId)]
  const people = await db
    .select({ id: users.id, name: users.name, email: users.email, language: users.language })
    .from(users)
    .where(and(inArray(users.id, userIds), notDeleted(users)))
    .orderBy(asc(users.name))

  const weeks = people.map((person) => {
    const lastEmail = told.find((week) => week.userId === person.id)
    const current = published.filter((shift) => shift.person.id === person.id).map(toToldShift)

    return {
      person,
      isFirst: lastEmail === undefined,
      current,
      changes: changesBetween(lastEmail?.shifts ?? [], current, now),
    }
  })

  return { companyName: bar!.name, updates: weeks.filter((week) => week.changes.length > 0) }
}

function toToldShift({ id, date, startTime, endTime, position, notes }: Shift): ToldShift {
  return { id, date, startTime, endTime, position: { id: position.id, name: position.name }, notes }
}

// The whole week, with a mark on what is different, plus the cancelled shifts
function toLines(current: ToldShift[], changes: ShiftChange[]): EmailLine[] {
  const unchanged = current.filter((shift) => !changes.some((change) => change.shift.id === shift.id))

  return [
    ...unchanged.map(toLine),
    ...changes.map((change) => ({
      ...toLine(change.shift),
      mark: change.kind === 'changed' ? { kind: change.kind, before: toLine(change.before) } : { kind: change.kind },
    })),
  ]
}

function toLine({ date, startTime, endTime, position, notes }: ToldShift): EmailLine {
  return { date, startTime, endTime, position: position.name, notes }
}
