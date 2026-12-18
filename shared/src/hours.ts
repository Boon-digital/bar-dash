import { z } from 'zod'

// The hours of the bar (opening hours) and of the staff (availability). The rules are almost the same.
// The only differences: a person can be available all day, and picks a reason from a list

// A time like "16:00", in steps of 15 minutes
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):(00|15|30|45)$/)

// Available all day, from midnight to midnight. The bar does not use it: that one always opens and closes
export const allDay = { startTime: '00:00', endTime: '00:00' }

interface Times {
  startTime: string | null
  endTime: string | null
}

export function isAllDay({ startTime, endTime }: Times) {
  return startTime === allDay.startTime && endTime === allDay.endTime
}

// 16:00-16:00 would be open for zero minutes
const barTimesAreRight = ({ startTime, endTime }: Times) => startTime === null || startTime !== endTime
const staffTimesAreRight = (times: Times) => isAllDay(times) || barTimesAreRight(times)

// ---------- The normal week ----------

// A day that the bar is open, or that someone can work
const daySchema = z.object({
  // 0 = Monday ... 6 = Sunday
  dayOfWeek: z.int().min(0).max(6),
  startTime: timeSchema,
  // Earlier than startTime = the next day
  endTime: timeSchema,
})
export type HoursDay = z.infer<typeof daySchema>

const everyDayOnce = (days: HoursDay[]) => new Set(days.map((day) => day.dayOfWeek)).size === days.length

// Only the days that the bar is open. A day that is not in the list is closed
export const openingWeekSchema = z.array(daySchema.refine(barTimesAreRight, { path: ['endTime'] })).refine(everyDayOnce)

// Only the days that someone can work
export const availabilityWeekSchema = z
  .array(daySchema.refine(staffTimesAreRight, { path: ['endTime'] }))
  .refine(everyDayOnce)

// ---------- Exceptions ----------

// Other hours on certain dates. Both times null = closed, or someone can't work
const exceptionSchema = z
  .object({
    startDate: z.iso.date(),
    endDate: z.iso.date(),
    startTime: timeSchema.nullable(),
    endTime: timeSchema.nullable(),
    // Can be empty
    reason: z.string().trim(),
  })
  // Dates like "2026-12-24" are in the right order when you compare them as text
  .refine((exception) => exception.endDate >= exception.startDate, { path: ['endDate'] })
  .refine((exception) => (exception.startTime === null) === (exception.endTime === null), { path: ['endTime'] })
export type HoursExceptionInput = z.infer<typeof exceptionSchema>

export const openingExceptionInputSchema = exceptionSchema.refine(barTimesAreRight, { path: ['endTime'] })

// A list and no free text: so nobody types what is wrong with someone, because that is private
export const staffReasons = ['sick', 'holiday', 'school', 'personal', 'other'] as const

export const availabilityExceptionInputSchema = exceptionSchema
  .refine(staffTimesAreRight, { path: ['endTime'] })
  .refine(({ reason }) => reason === '' || staffReasons.some((other) => other === reason), { path: ['reason'] })

// From which date you want to see exceptions. Without it: today and later
export const hoursFromSchema = z.object({ from: z.iso.date().optional() })

// An exception as the API sends it to the browser
export type HoursException = HoursExceptionInput & { id: string }

// ---------- Both together ----------

// The bar or one person, with all their hours. One row on the screen
export interface HoursOwner {
  id: string
  name: string
  week: HoursDay[]
  // Today and later, or from the date you asked for
  exceptions: HoursException[]
}

// Which date it is now in a timezone, e.g. "2026-12-24". In Swedish a date is written exactly like that
export function todayIn(timezone: string) {
  return new Date().toLocaleDateString('sv-SE', { timeZone: timezone })
}

// The date and the time now in a timezone, e.g. "2026-12-24 18:05". Swedish again: it writes them like that too
export function nowIn(timezone: string) {
  return new Date().toLocaleString('sv-SE', { timeZone: timezone }).slice(0, 16)
}
