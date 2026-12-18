import { z } from 'zod'
import type { shiftStatusEnum } from './db/shifts.ts'
import { timeSchema } from './hours.ts'
import type { Position } from './position.ts'

export type ShiftStatus = (typeof shiftStatusEnum.enumValues)[number]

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

const hasMinutes = (shift: { startTime: string; endTime: string }) => shift.startTime !== shift.endTime

export const shiftInputSchema = shiftFields
  // Not "cancelled": that only comes from deleting
  .extend({ status: z.enum(['draft', 'published']) })
  .refine(hasMinutes, { path: ['endTime'] })
export type ShiftInput = z.infer<typeof shiftInputSchema>

const draftInputSchema = shiftFields.refine(hasMinutes, { path: ['endTime'] })
export type DraftInput = z.infer<typeof draftInputSchema>
export const draftsInputSchema = z.object({ shifts: z.array(draftInputSchema) })

// Both days count
export const shiftPeriodSchema = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine((period) => period.to >= period.from, { path: ['to'] })
export type ShiftPeriod = z.infer<typeof shiftPeriodSchema>

export const shiftEmailSchema = z.object({ emailTo: z.array(z.uuid()).default([]) })
export type ShiftEmail = z.infer<typeof shiftEmailSchema>

export const removeShiftSchema = z.object({ email: z.stringbool().default(false) })

export const publishSchema = z
  .object({ from: z.iso.date(), to: z.iso.date(), email: z.boolean() })
  .refine((period) => period.to >= period.from, { path: ['to'] })
export type PublishInput = z.infer<typeof publishSchema>

// Names whose email failed. The change is saved anyway
export interface EmailResult {
  notSentTo: string[]
}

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
