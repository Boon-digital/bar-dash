import { z } from 'zod'

// A time like "16:00", in steps of 15 minutes
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):(00|15|30|45)$/)

// A day of the normal week that the bar is open
export const openingDaySchema = z
  .object({
    // 0 = Monday ... 6 = Sunday
    dayOfWeek: z.int().min(0).max(6),
    startTime: timeSchema,
    // Earlier than startTime = the next day
    endTime: timeSchema,
  })
  .refine((day) => day.startTime !== day.endTime, { path: ['endTime'] })
export type OpeningDay = z.infer<typeof openingDaySchema>

// The normal week: only the days that the bar is open. A day that is not in the list is closed
export const openingWeekSchema = z
  .array(openingDaySchema)
  .refine((days) => new Set(days.map((day) => day.dayOfWeek)).size === days.length)

// Other hours on certain dates. Both times null = closed all day
export const openingExceptionInputSchema = z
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
  .refine((exception) => exception.startTime === null || exception.startTime !== exception.endTime, {
    path: ['endTime'],
  })
export type OpeningExceptionInput = z.infer<typeof openingExceptionInputSchema>

// An exception as the API sends it to the browser
export type OpeningException = OpeningExceptionInput & { id: string }

// Which date it is now in a timezone, e.g. "2026-12-24". In Swedish a date is written exactly like that
export function todayIn(timezone: string) {
  return new Date().toLocaleDateString('sv-SE', { timeZone: timezone })
}
