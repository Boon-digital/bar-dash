import { describe, expect, it } from 'vitest'
import { shiftInputSchema, shiftPeriodSchema } from '../src/shift.ts'

const shift = {
  userId: '019400d0-0000-7000-8000-000000000001',
  positionId: '019400d0-0000-7000-8000-000000000002',
  date: '2026-12-04',
  startTime: '18:00',
  endTime: '02:00',
  status: 'draft',
  notes: '',
}

describe('shiftInputSchema', () => {
  it('takes a shift, also until the next day', () => {
    expect(shiftInputSchema.safeParse(shift).success).toBe(true)
  })

  it.each([
    { what: 'a shift without a person', change: { userId: null } },
    { what: 'a shift without a position', change: { positionId: null } },
    { what: 'a date that does not exist', change: { date: '2026-02-30' } },
    { what: 'a time that is not a step of 15 minutes', change: { startTime: '18:10' } },
    { what: 'the same time twice', change: { endTime: '18:00' } },
    { what: 'a status that only deleting can give', change: { status: 'cancelled' } },
  ])('does not take $what', ({ change }) => {
    expect(shiftInputSchema.safeParse({ ...shift, ...change }).success).toBe(false)
  })
})

describe('shiftPeriodSchema', () => {
  it('can be one day or more, but not end before it starts', () => {
    expect(shiftPeriodSchema.safeParse({ from: '2026-12-04', to: '2026-12-04' }).success).toBe(true)
    expect(shiftPeriodSchema.safeParse({ from: '2026-12-07', to: '2026-12-13' }).success).toBe(true)
    expect(shiftPeriodSchema.safeParse({ from: '2026-12-13', to: '2026-12-07' }).success).toBe(false)
  })
})
