import { and, asc, eq, gte, inArray, isNull, lte, ne } from 'drizzle-orm'
import {
  allDay,
  company,
  scheduleExceptions,
  scheduleHours,
  todayIn,
  type HoursDay,
  type HoursException,
  type HoursExceptionInput,
} from '@bardash/shared'
import { db, type Db, type Tx } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'
import { getCompany } from '../company/company.service.ts'

// The hours of the bar and of the staff are in the same two tables, with the same rules. So both use these functions.
// The only difference is whose hours they are: the id of a person, or null for the bar
export type Owner = string | null

// Always use these two in a query. Without them you would also send the reasons of the staff to everyone, e.g. "Sick"
const hoursOf = (owner: Owner) => (owner === null ? isNull(scheduleHours.userId) : eq(scheduleHours.userId, owner))
const exceptionsOf = (owner: Owner) =>
  and(
    owner === null ? isNull(scheduleExceptions.userId) : eq(scheduleExceptions.userId, owner),
    notDeleted(scheduleExceptions),
  )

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
const dayOrder = [asc(scheduleHours.dayOfWeek), asc(scheduleHours.startTime)]
const exceptionOrder = [asc(scheduleExceptions.startDate), asc(scheduleExceptions.startTime)]

// Postgres gives "16:00:00". We only use hours and minutes: "16:00"
const withoutSeconds = (time: string) => time.slice(0, 5)

function toDay(row: HoursDay): HoursDay {
  return { ...row, startTime: withoutSeconds(row.startTime), endTime: withoutSeconds(row.endTime) }
}

function toException(row: HoursException): HoursException {
  return {
    ...row,
    startTime: row.startTime && withoutSeconds(row.startTime),
    endTime: row.endTime && withoutSeconds(row.endTime),
  }
}

// ---------- The normal week ----------

export async function getWeek(owner: Owner, from: Db = db): Promise<HoursDay[]> {
  const days = await from
    .select(dayFields)
    .from(scheduleHours)
    .where(hoursOf(owner))
    .orderBy(...dayOrder)

  return days.map(toDay)
}

// Replaces the whole week. A closed day has no row, so this is easier than finding out what changed
export function saveWeek(owner: Owner, days: HoursDay[]): Promise<HoursDay[]> {
  return db.transaction(async (tx) => {
    await waitForOthers(tx)
    await tx
      .delete(scheduleHours)
      .where(hoursOf(owner))

    // Closed on all seven days: there is nothing to add
    if (days.length > 0) {
      await tx
        .insert(scheduleHours)
        .values(days.map((day) => ({ ...day, userId: owner })))
    }

    return getWeek(owner, tx)
  })
}

// A new person is available all day on every day, until someone changes it
export async function addFirstWeek(tx: Tx, userId: string) {
  await tx
    .insert(scheduleHours)
    .values([0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ userId, dayOfWeek, ...allDay })))
}

// ---------- Exceptions ----------

// Today and later, the first one on top. A long one stays until its last day.
// `from`: start at another date. The roster needs that for a week in the past
export async function listExceptions(owner: Owner, from?: string): Promise<HoursException[]> {
  const { timezone } = await getCompany()
  const rows = await db
    .select(exceptionFields)
    .from(scheduleExceptions)
    .where(and(exceptionsOf(owner), gte(scheduleExceptions.endDate, from ?? todayIn(timezone))))
    .orderBy(...exceptionOrder)

  return rows.map(toException)
}

export function addException(owner: Owner, input: HoursExceptionInput, createdBy: string): Promise<HoursException> {
  return db.transaction(async (tx) => {
    await checkException(tx, owner, input)
    const [created] = await tx
      .insert(scheduleExceptions)
      .values({ ...input, userId: owner, createdBy })
      .returning(exceptionFields)

    return toException(created!)
  })
}

export function updateException(owner: Owner, id: string, input: HoursExceptionInput): Promise<HoursException> {
  return db.transaction(async (tx) => {
    await checkException(tx, owner, input, id)
    const [updated] = await tx
      .update(scheduleExceptions)
      .set(input)
      .where(and(eq(scheduleExceptions.id, id), exceptionsOf(owner)))
      .returning(exceptionFields)

    if (!updated) throw new AppError('NOT_FOUND', 'Exception not found')

    return toException(updated)
  })
}

export async function removeException(owner: Owner, id: string) {
  const removed = await db
    .update(scheduleExceptions)
    .set({ deletedAt: new Date() })
    .where(and(eq(scheduleExceptions.id, id), exceptionsOf(owner)))
    .returning({ id: scheduleExceptions.id })

  if (removed.length === 0) throw new AppError('NOT_FOUND', 'Exception not found')
}

// Stops when the exception is over already, or does not go together with another one.
// `id` is the exception you are changing: that one can't be in its own way
async function checkException(tx: Tx, owner: Owner, input: HoursExceptionInput, id?: string) {
  const { timezone } = await getCompany()

  if (input.endDate < todayIn(timezone)) throw new AppError('EXCEPTION_IN_PAST', 'This exception is in the past')

  await waitForOthers(tx)
  // Two periods share a day when each one starts before the other one ends
  const onTheSameDays = await tx
    .select(exceptionFields)
    .from(scheduleExceptions)
    .where(
      and(
        exceptionsOf(owner),
        lte(scheduleExceptions.startDate, input.endDate),
        gte(scheduleExceptions.endDate, input.startDate),
        id ? ne(scheduleExceptions.id, id) : undefined,
      ),
    )
    .orderBy(...exceptionOrder)
  const clash = onTheSameDays.find((other) => {
    // Someone can get sick during their holiday. The bar can't be closed twice
    if (owner !== null && (isClosed(input) || isClosed(other))) return false

    return hoursClash(input, other)
  })

  // The details go to the browser, so it can say which one is in the way
  if (clash) throw new AppError('EXCEPTION_CLASH', 'This clashes with another exception', toException(clash))
}

type Times = Pick<HoursExceptionInput, 'startTime' | 'endTime'>

// Closed all day, or someone can't work
function isClosed({ startTime }: Times) {
  return startTime === null
}

// 12:00-15:00 and 17:00-23:00 is fine: then the bar is open twice that day
function hoursClash(a: Times, b: Times) {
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

// ---------- A lot of people at once ----------

// The hours of all these people, in two queries. Asking for each person apart would be two queries per person.
// `from`: the same as in listExceptions
export async function getHoursOfPeople(userIds: string[], from?: string) {
  const { timezone } = await getCompany()
  const days = await db
    .select({ userId: scheduleHours.userId, day: dayFields })
    .from(scheduleHours)
    .where(inArray(scheduleHours.userId, userIds))
    .orderBy(...dayOrder)
  const exceptions = await db
    .select({ userId: scheduleExceptions.userId, exception: exceptionFields })
    .from(scheduleExceptions)
    .where(
      and(
        inArray(scheduleExceptions.userId, userIds),
        notDeleted(scheduleExceptions),
        gte(scheduleExceptions.endDate, from ?? todayIn(timezone)),
      ),
    )
    .orderBy(...exceptionOrder)

  return {
    weekOf: (userId: string) => days.filter((row) => row.userId === userId).map((row) => toDay(row.day)),
    exceptionsOf: (userId: string) =>
      exceptions.filter((row) => row.userId === userId).map((row) => toException(row.exception)),
  }
}
