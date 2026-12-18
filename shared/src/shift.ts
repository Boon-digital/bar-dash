import { z } from 'zod'
import type { shiftStatusEnum } from './db/shifts.ts'
import { timeSchema } from './hours.ts'
import type { Position } from './position.ts'

export type ShiftStatus = (typeof shiftStatusEnum.enumValues)[number]

// Who works when. The date and times are those of the bar: the API turns them into exact moments,
// so the browser never has to think about timezones
const shiftFields = z.object({
  userId: z.uuid(),
  positionId: z.uuid(),
  // The day it starts
  date: z.iso.date(),
  startTime: timeSchema,
  // Earlier than startTime = the next day
  endTime: timeSchema,
  // Can be empty
  notes: z.string().trim(),
})

// 18:00-18:00 would be a shift of zero minutes
const hasMinutes = (shift: { startTime: string; endTime: string }) => shift.startTime !== shift.endTime

// What you fill in, for a new shift and when you change one
export const shiftInputSchema = shiftFields
  // Not "cancelled": a shift only gets that when you delete it
  .extend({ status: z.enum(['draft', 'published']) })
  .refine(hasMinutes, { path: ['endTime'] })
export type ShiftInput = z.infer<typeof shiftInputSchema>

// Many new drafts at once, for Copy last week. The browser picks which shifts can be copied;
// the API saves all of them, or none when one is wrong. An empty list just adds nothing
const draftInputSchema = shiftFields.refine(hasMinutes, { path: ['endTime'] })
export type DraftInput = z.infer<typeof draftInputSchema>
export const draftsInputSchema = z.object({ shifts: z.array(draftInputSchema) })

// Which days you want to see. Both days count, so a week is Monday to Sunday
export const shiftPeriodSchema = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine((period) => period.to >= period.from, { path: ['to'] })
export type ShiftPeriod = z.infer<typeof shiftPeriodSchema>

// Who gets an email about a new or changed shift (decisions 178, 179). The dialog decides: Lisa and Tom, or only
// Tom when you also mark Lisa sick. The API only emails people whose week really changed
export const shiftEmailSchema = z.object({ emailTo: z.array(z.uuid()).default([]) })
export type ShiftEmail = z.infer<typeof shiftEmailSchema>

// Deleting a published shift: email the person that it is cancelled? For example ?email=true
export const removeShiftSchema = z.object({ email: z.stringbool().default(false) })

// Publish all drafts that start on these days, and email the people who have one (176)
export const publishSchema = z
  .object({ from: z.iso.date(), to: z.iso.date(), email: z.boolean() })
  .refine((period) => period.to >= period.from, { path: ['to'] })
export type PublishInput = z.infer<typeof publishSchema>

// After saving, deleting or publishing: the names of the people whose email could not be sent. Usually empty.
// The change itself is saved anyway: the manager only has to tell them another way
export interface EmailResult {
  notSentTo: string[]
}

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
