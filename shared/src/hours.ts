import { z } from 'zod'

export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):(00|15|30|45)$/)

// An end before the start is the next day
export interface Hours {
  startTime: string
  endTime: string
}

// Midnight to midnight. Only for staff
export const allDay = { startTime: '00:00', endTime: '00:00' }

interface Times {
  startTime: string | null
  endTime: string | null
}

export function isAllDay({ startTime, endTime }: Times) {
  return startTime === allDay.startTime && endTime === allDay.endTime
}

const barTimesAreRight = ({ startTime, endTime }: Times) => startTime === null || startTime !== endTime
const staffTimesAreRight = (times: Times) => isAllDay(times) || barTimesAreRight(times)

// ---------- The normal week ----------

const daySchema = z.object({
  // 0 = Monday
  dayOfWeek: z.int().min(0).max(6),
  startTime: timeSchema,
  // Earlier than startTime = the next day
  endTime: timeSchema,
})
export type HoursDay = z.infer<typeof daySchema>

const everyDayOnce = (days: HoursDay[]) => new Set(days.map((day) => day.dayOfWeek)).size === days.length

export const openingWeekSchema = z.array(daySchema.refine(barTimesAreRight, { path: ['endTime'] })).refine(everyDayOnce)

export const availabilityWeekSchema = z
  .array(daySchema.refine(staffTimesAreRight, { path: ['endTime'] }))
  .refine(everyDayOnce)

// ---------- Exceptions ----------

// Both null = closed, or can't work
const exceptionSchema = z
  .object({
    startDate: z.iso.date(),
    endDate: z.iso.date(),
    startTime: timeSchema.nullable(),
    endTime: timeSchema.nullable(),
    reason: z.string().trim(),
  })
  // Dates like "2026-12-24" sort right as text
  .refine((exception) => exception.endDate >= exception.startDate, { path: ['endDate'] })
  .refine((exception) => (exception.startTime === null) === (exception.endTime === null), { path: ['endTime'] })
export type HoursExceptionInput = z.infer<typeof exceptionSchema>

export const openingExceptionInputSchema = exceptionSchema.refine(barTimesAreRight, { path: ['endTime'] })

// A list, no free text: reasons are private
export const staffReasons = ['sick', 'holiday', 'school', 'personal', 'other'] as const

export const availabilityExceptionInputSchema = exceptionSchema
  .refine(staffTimesAreRight, { path: ['endTime'] })
  .refine(({ reason }) => reason === '' || staffReasons.some((other) => other === reason), { path: ['reason'] })

export const hoursFromSchema = z.object({ from: z.iso.date().optional() })

export type HoursException = HoursExceptionInput & { id: string }

// ---------- Both together ----------

export interface HoursOwner {
  id: string
  name: string
  week: HoursDay[]
  exceptions: HoursException[]
}

// sv-SE writes dates as "2026-12-24"
export function todayIn(timezone: string) {
  return new Date().toLocaleDateString('sv-SE', { timeZone: timezone })
}

// sv-SE writes "2026-12-24 18:05"
export function nowIn(timezone: string) {
  return new Date().toLocaleString('sv-SE', { timeZone: timezone }).slice(0, 16)
}
