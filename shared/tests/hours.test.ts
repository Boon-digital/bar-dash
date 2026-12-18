import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  allDay,
  availabilityExceptionInputSchema,
  availabilityWeekSchema,
  openingExceptionInputSchema,
  openingWeekSchema,
  nowIn,
  todayIn,
} from '../src/hours.ts'

const friday = { dayOfWeek: 4, startTime: '16:00', endTime: '02:00' }
const christmas = {
  startDate: '2026-12-25',
  endDate: '2026-12-26',
  startTime: null,
  endTime: null,
  reason: 'Christmas',
}

describe('openingWeekSchema', () => {
  it('takes only the days that the bar is open, also until the next day', () => {
    expect(openingWeekSchema.safeParse([friday]).success).toBe(true)
    expect(openingWeekSchema.safeParse([]).success).toBe(true)
  })

  it.each([
    { what: 'the same time twice', days: [{ ...friday, endTime: '16:00' }] },
    { what: 'a time that is not a step of 15 minutes', days: [{ ...friday, startTime: '16:10' }] },
    { what: 'a time that does not exist', days: [{ ...friday, startTime: '24:00' }] },
    { what: 'a day that does not exist', days: [{ ...friday, dayOfWeek: 7 }] },
    { what: 'the same day twice', days: [friday, { ...friday, startTime: '12:00' }] },
  ])('does not take $what', ({ days }) => {
    expect(openingWeekSchema.safeParse(days).success).toBe(false)
  })
})

describe('openingExceptionInputSchema', () => {
  it('can be closed, or have other hours', () => {
    expect(openingExceptionInputSchema.safeParse(christmas).success).toBe(true)
    expect(
      openingExceptionInputSchema.safeParse({ ...christmas, startTime: '17:00', endTime: '00:30', reason: '' }).success,
    ).toBe(true)
  })

  it.each([
    { what: 'an end before the start', change: { endDate: '2026-12-24' } },
    { what: 'a date that does not exist', change: { startDate: '2026-02-30' } },
    { what: 'only one time', change: { startTime: '17:00' } },
    { what: 'the same time twice', change: { startTime: '17:00', endTime: '17:00' } },
  ])('does not take $what', ({ change }) => {
    expect(openingExceptionInputSchema.safeParse({ ...christmas, ...change }).success).toBe(false)
  })
})

describe('availability', () => {
  it('can be all day. The bar always opens and closes', () => {
    const week = [{ dayOfWeek: 0, ...allDay }]
    const exception = { ...christmas, ...allDay, reason: '' }

    expect(availabilityWeekSchema.safeParse(week).success).toBe(true)
    expect(availabilityExceptionInputSchema.safeParse(exception).success).toBe(true)
    expect(openingWeekSchema.safeParse(week).success).toBe(false)
    expect(openingExceptionInputSchema.safeParse(exception).success).toBe(false)
  })

  it('does not take another time twice', () => {
    expect(availabilityWeekSchema.safeParse([{ ...friday, endTime: '16:00' }]).success).toBe(false)
  })

  it('only takes a reason from the list, or none', () => {
    const withReason = (reason: string) => availabilityExceptionInputSchema.safeParse({ ...christmas, reason }).success

    expect(withReason('sick')).toBe(true)
    expect(withReason('')).toBe(true)
    expect(withReason('Broke a leg')).toBe(false)
  })
})

describe('todayIn', () => {
  afterEach(() => vi.useRealTimers())

  it('looks at the clock of the bar, not at the clock of the server', () => {
    vi.useFakeTimers({ now: new Date('2026-12-24T23:30:00Z') })

    expect(todayIn('UTC')).toBe('2026-12-24')
    // In Amsterdam it is already half past twelve at night
    expect(todayIn('Europe/Amsterdam')).toBe('2026-12-25')
  })
})

describe('nowIn', () => {
  afterEach(() => vi.useRealTimers())

  it('is the clock of the bar, and not of your computer', () => {
    vi.useFakeTimers({ now: new Date('2026-12-04T23:30:00Z') })

    expect(nowIn('Europe/Amsterdam')).toBe('2026-12-05 00:30')
    expect(nowIn('America/New_York')).toBe('2026-12-04 18:30')
  })
})
