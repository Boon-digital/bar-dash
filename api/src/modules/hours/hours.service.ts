import { and, asc, eq, gte, inArray, isNull, lte, ne } from 'drizzle-orm'
import {
  allDay,
  company,
  overlap,
  scheduleExceptions,
  scheduleHours,
  todayIn,
  toSpan,
  type HoursDay,
  type HoursException,
  type HoursExceptionInput,
} from '@bardash/shared'
import { db, type Db, type Tx } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'
import { getCompany } from '../company/company.service.ts'

// Bar and staff hours share these tables: userId null = the bar
export type Owner = string | null

// Use these in every query, or staff rows leak into the bar's hours
const hoursOf = (owner: Owner) => (owner === null ? isNull(scheduleHours.userId) : eq(scheduleHours.userId, owner))
const exceptionsOf = (owner: Owner) =>
  and(
    owner === null ? isNull(scheduleExceptions.userId) : eq(scheduleExceptions.userId, owner),
    notDeleted(scheduleExceptions),
  )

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

// Postgres gives "16:00:00", we use "16:00"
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

// Replaces the whole week instead of working out what changed
export function saveWeek(owner: Owner, days: HoursDay[]): Promise<HoursDay[]> {
  return db.transaction(async (tx) => {
    await waitForOthers(tx)
    await tx
      .delete(scheduleHours)
      .where(hoursOf(owner))

    if (days.length > 0) {
      await tx
        .insert(scheduleHours)
        .values(days.map((day) => ({ ...day, userId: owner })))
    }

    return getWeek(owner, tx)
  })
}

export async function addFirstWeek(tx: Tx, userId: string) {
  await tx
    .insert(scheduleHours)
    .values([0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ userId, dayOfWeek, ...allDay })))
}

// ---------- Exceptions ----------

// Filters on the end date, so a long one stays until its last day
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

// `id`: the exception being changed, so it does not clash with itself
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
    // Staff exceptions may overlap (sick during a holiday), the bar's may not
    if (owner !== null && (isClosed(input) || isClosed(other))) return false

    return hoursClash(input, other)
  })

  if (clash) throw new AppError('EXCEPTION_CLASH', 'This clashes with another exception', toException(clash))
}

type Times = Pick<HoursExceptionInput, 'startTime' | 'endTime'>

function isClosed({ startTime }: Times) {
  return startTime === null
}

function hoursClash(a: Times, b: Times) {
  if (!a.startTime || !a.endTime || !b.startTime || !b.endTime) return true

  return overlap(
    toSpan({ startTime: a.startTime, endTime: a.endTime }),
    toSpan({ startTime: b.startTime, endTime: b.endTime }),
  )
}

// Locks the company row, so two saves at once go one after the other
async function waitForOthers(tx: Tx) {
  await tx
    .select({ id: company.id })
    .from(company)
    .for('update')
}

// ---------- A lot of people at once ----------

// Two queries for everyone, not two per person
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
