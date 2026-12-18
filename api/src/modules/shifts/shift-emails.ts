import { and, eq, inArray } from 'drizzle-orm'
import { addDays, company, emailLogs, shifts, users } from '@bardash/shared'
import { db } from '../../db/index.ts'
import { env } from '../../lib/env.ts'
import { logger } from '../../lib/logger.ts'
import { mailer } from '../../lib/mailer.ts'
import { notDeleted } from '../../lib/soft-delete.ts'
import { selectShifts, startsBetween } from './shift-query.ts'
import { lineOf, type WeekNews } from './shift-news.ts'
import { weekEmail, type EmailLine } from './week-email.ts'

// Call after saving, so the email matches the database. Returns the names whose email failed
export async function emailWeeks(news: WeekNews[], reason: 'publish' | 'change', sentBy: string) {
  if (news.length === 0) return []

  const userIds = news.map((item) => item.userId)
  const people = await db
    .select({ id: users.id, name: users.name, email: users.email, language: users.language })
    .from(users)
    .where(and(inArray(users.id, userIds), notDeleted(users)))
  const [bar] = await db
    .select({ name: company.name })
    .from(company)

  const emails = []

  for (const item of news) {
    const person = people.find((someone) => someone.id === item.userId)

    if (!person) continue

    const week = await publishedWeek(person.id, item.weekStart)
    const lines: EmailLine[] = [
      ...week.map((shift) => ({ ...lineOf(shift), mark: item.marks.get(shift.id) })),
      ...item.cancelled.map((line) => ({ ...line, mark: { kind: 'cancelled' as const } })),
    ]
    const content = weekEmail({
      language: person.language ?? 'nl',
      name: person.name,
      company: bar?.name ?? '',
      reason,
      day: item.weekStart,
      lines,
      link: `${env.APP_URL}/roster?date=${item.weekStart}`,
    })
    emails.push({ person, weekStart: item.weekStart, mail: { to: person.email, ...content } })
  }

  if (emails.length === 0) return []

  // All in one batch: it all goes out, or nothing does
  let ids: string[] = []
  let error: string | null = null

  try {
    ids = await mailer.send(emails.map((email) => email.mail))
  } catch (err) {
    error = err instanceof Error ? err.message : 'Sending failed'
    logger.warn({ err }, 'Sending the roster emails failed')
  }

  await db
    .insert(emailLogs)
    .values(
      emails.map(({ person, weekStart, mail }, index) => ({
        userId: person.id,
        toAddress: mail.to,
        weekStart,
        subject: mail.subject,
        body: mail.text,
        sentBy,
        resendId: ids[index] ?? null,
        error,
      })),
    )

  return error ? emails.map(({ person }) => person.name) : []
}

function publishedWeek(userId: string, weekStart: string) {
  return selectShifts(db).where(
    and(eq(shifts.userId, userId), eq(shifts.status, 'published'), startsBetween(weekStart, addDays(weekStart, 6))),
  )
}
