import { z } from 'zod'
import type { shiftStatusEnum } from './db/shifts.ts'
import { timeSchema } from './hours.ts'
import type { Position } from './position.ts'

export type ShiftStatus = (typeof shiftStatusEnum.enumValues)[number]

// What you fill in, for a new shift and when you change one. The date and times are those of the bar:
// the API turns them into exact moments, so the browser never has to think about timezones
export const shiftInputSchema = z
  .object({
    userId: z.uuid(),
    positionId: z.uuid(),
    // The day it starts
    date: z.iso.date(),
    startTime: timeSchema,
    // Earlier than startTime = the next day
    endTime: timeSchema,
    // Not "cancelled": a shift only gets that when you delete it
    status: z.enum(['draft', 'published']),
    // Can be empty
    notes: z.string().trim(),
  })
  // 18:00-18:00 would be a shift of zero minutes
  .refine((shift) => shift.startTime !== shift.endTime, { path: ['endTime'] })
export type ShiftInput = z.infer<typeof shiftInputSchema>

// Which days you want to see. Both days count, so a week is Monday to Sunday
export const shiftPeriodSchema = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine((period) => period.to >= period.from, { path: ['to'] })
export type ShiftPeriod = z.infer<typeof shiftPeriodSchema>

// A shift as the API sends it to the browser. With the names, because the staff can't ask for the list of users,
// and because someone who left is not in that list any more
export interface Shift {
  id: string
  person: { id: string; name: string }
  position: Position
  date: string
  startTime: string
  endTime: string
  status: ShiftStatus
  notes: string
}
