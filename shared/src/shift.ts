import { z } from 'zod'
import { timeSchema, type Hours } from './hours.ts'
import type { Position } from './position.ts'
import { addDays } from './week.ts'

// Follows from the week: staff see every shift of a published week, and no drafts
export type ShiftStatus = 'draft' | 'published'

// On the bar's clock: the API converts to exact moments
const shiftFields = z.object({
  userId: z.uuid(),
  positionId: z.uuid(),
  date: z.iso.date(),
  startTime: timeSchema,
  // Earlier than startTime = the next day
  endTime: timeSchema,
  notes: z.string().trim(),
})

export const shiftInputSchema = shiftFields.refine((shift) => shift.startTime !== shift.endTime, { path: ['endTime'] })
export type ShiftInput = z.infer<typeof shiftInputSchema>
export const shiftsInputSchema = z.object({ shifts: z.array(shiftInputSchema) })

// Both days count
export const shiftPeriodSchema = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine((period) => period.to >= period.from, { path: ['to'] })
export type ShiftPeriod = z.infer<typeof shiftPeriodSchema>

// With names: staff can't fetch the users list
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

// `now` is on the bar's clock, from nowIn(). A shift that is busy now is not over yet
export function isOver(shift: Hours & { date: string }, now: string) {
  // Until 02:00 is the next day
  const endDate = shift.endTime < shift.startTime ? addDays(shift.date, 1) : shift.date

  return `${endDate} ${shift.endTime}` <= now
}

// ---------- Publish a week, and send updates ----------

// Any day of the week
export const weekInputSchema = z.object({ day: z.iso.date() })

// The part of a shift that an email tells
export interface ToldShift extends Hours {
  id: string
  date: string
  position: Pick<Position, 'id' | 'name'>
  notes: string
}

export type ShiftChange =
  | { kind: 'new'; shift: ToldShift }
  | { kind: 'changed'; before: ToldShift; shift: ToldShift }
  | { kind: 'cancelled'; shift: ToldShift }

// Someone whose week is different from their last email. Always has at least one change
export interface WeekUpdate {
  person: { id: string; name: string }
  changes: ShiftChange[]
}

export interface WeekStatus {
  isPublished: boolean
  // Who has to get an email. Empty while the week is not published
  updates: WeekUpdate[]
}
