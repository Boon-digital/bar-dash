import { and, asc, eq, gte, isNull, lte, ne } from 'drizzle-orm'
import {
  company,
  scheduleExceptions,
  scheduleHours,
  todayIn,
  type OpeningDay,
  type OpeningException,
  type OpeningExceptionInput,
} from '@bardash/shared'
import { db, type Db, type Tx } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'
import { getCompany } from '../company/company.service.ts'

// The hours of the staff are in the same two tables, with a userId. These are only the ones of the bar.
// Without this you would also send the reasons of the staff to everyone, e.g. "Sick"
const hoursOfTheBar = isNull(scheduleHours.userId)
const exceptionsOfTheBar = and(isNull(scheduleExceptions.userId), notDeleted(scheduleExceptions))

// Only these fields go to the browser
const dayFields = {
  dayOfWeek: scheduleHours.dayOfWeek,
  startTime: scheduleHours.startTime,
  endTime: scheduleHours.endTime,
}
const exceptionFields = {
  id: scheduleExceptions.id,
  startDate: scheduleExceptions.startDate,
  endDate: scheduleExceptions.endDate,
  startTime: scheduleExceptions.startTime,
  endTime: scheduleExceptions.endTime,
  reason: scheduleExceptions.reason,
}

// Postgres gives "16:00:00". We only use hours and minutes: "16:00"
const withoutSeconds = (time: string) => time.slice(0, 5)

function toException(row: OpeningException): OpeningException {
  return {
    ...row,
    startTime: row.startTime && withoutSeconds(row.startTime),
    endTime: row.endTime && withoutSeconds(row.endTime),
  }
}

// ---------- The normal week ----------

export async function getWeek(from: Db = db): Promise<OpeningDay[]> {
  const days = await from
    .select(dayFields)
    .from(scheduleHours)
    .where(hoursOfTheBar)
    .orderBy(asc(scheduleHours.dayOfWeek), asc(scheduleHours.startTime))

  return days.map((day) => ({
    ...day,
    startTime: withoutSeconds(day.startTime),
    endTime: withoutSeconds(day.endTime),
  }))
}

// Replaces the whole week. A closed day has no row, so this is easier than finding out what changed
export function saveWeek(days: OpeningDay[]): Promise<OpeningDay[]> {
  return db.transaction(async (tx) => {
    await waitForOthers(tx)
    await tx
      .delete(scheduleHours)
      .where(hoursOfTheBar)

    // Closed on all seven days: there is nothing to add
    if (days.length > 0) {
      await tx
        .insert(scheduleHours)
        .values(days)
    }

    return getWeek(tx)
  })
}

// ---------- Exceptions ----------

// Today and later, the first one on top. A long one stays until its last day
export async function listExceptions(): Promise<OpeningException[]> {
  const { timezone } = await getCompany()
  const rows = await db
    .select(exceptionFields)
    .from(scheduleExceptions)
    .where(and(exceptionsOfTheBar, gte(scheduleExceptions.endDate, todayIn(timezone))))
    .orderBy(asc(scheduleExceptions.startDate), asc(scheduleExceptions.startTime))

  return rows.map(toException)
}

export function addException(input: OpeningExceptionInput, createdBy: string): Promise<OpeningException> {
  return db.transaction(async (tx) => {
    await checkException(tx, input)
    const [created] = await tx
      .insert(scheduleExceptions)
      .values({ ...input, createdBy })
      .returning(exceptionFields)

    return toException(created!)
  })
}

export function updateException(id: string, input: OpeningExceptionInput): Promise<OpeningException> {
  return db.transaction(async (tx) => {
    await checkException(tx, input, id)
    const [updated] = await tx
      .update(scheduleExceptions)
      .set(input)
      .where(and(eq(scheduleExceptions.id, id), exceptionsOfTheBar))
      .returning(exceptionFields)

    if (!updated) throw new AppError('NOT_FOUND', 'Exception not found')

    return toException(updated)
  })
}

export async function removeException(id: string) {
  const removed = await db
    .update(scheduleExceptions)
    .set({ deletedAt: new Date() })
    .where(and(eq(scheduleExceptions.id, id), exceptionsOfTheBar))
    .returning({ id: scheduleExceptions.id })

  if (removed.length === 0) throw new AppError('NOT_FOUND', 'Exception not found')
}

// Stops when the exception is over already, or does not go together with another one.
// `id` is the exception you are changing: that one can't be in its own way
async function checkException(tx: Tx, input: OpeningExceptionInput, id?: string) {
  const { timezone } = await getCompany()

  if (input.endDate < todayIn(timezone)) throw new AppError('EXCEPTION_IN_PAST', 'This exception is in the past')

  await waitForOthers(tx)
  // Two periods share a day when each one starts before the other one ends
  const onTheSameDays = await tx
    .select(exceptionFields)
    .from(scheduleExceptions)
    .where(
      and(
        exceptionsOfTheBar,
        lte(scheduleExceptions.startDate, input.endDate),
        gte(scheduleExceptions.endDate, input.startDate),
        id ? ne(scheduleExceptions.id, id) : undefined,
      ),
    )
    .orderBy(asc(scheduleExceptions.startDate), asc(scheduleExceptions.startTime))
  const clash = onTheSameDays.find((other) => hoursClash(input, other))

  // The details go to the browser, so it can say which one is in the way
  if (clash) throw new AppError('EXCEPTION_CLASH', 'This clashes with another exception', toException(clash))
}

type Hours = Pick<OpeningExceptionInput, 'startTime' | 'endTime'>

// 12:00-15:00 and 17:00-23:00 is fine: then the bar is open twice that day
function hoursClash(a: Hours, b: Hours) {
  // Closed all day does not go together with anything
  if (!a.startTime || !a.endTime || !b.startTime || !b.endTime) return true

  const [startA, endA] = toMinutes(a.startTime, a.endTime)
  const [startB, endB] = toMinutes(b.startTime, b.endTime)

  return startA < endB && startB < endA
}

// In minutes since midnight, so a time after midnight is later than one before: 17:00-00:30 becomes 1020-1470
function toMinutes(startTime: string, endTime: string): [number, number] {
  const [start, end] = [startTime, endTime].map((time) => {
    const [hours, minutes] = time.split(':').map(Number)

    return hours! * 60 + minutes!
  }) as [number, number]

  return [start, end <= start ? end + 24 * 60 : end]
}

// Two people who save at the same moment go one after the other, so the second one sees what the first one saved.
// It locks the row of the company, because that one always exists. The lock is gone when the transaction is done
async function waitForOthers(tx: Tx) {
  await tx
    .select({ id: company.id })
    .from(company)
    .for('update')
}
