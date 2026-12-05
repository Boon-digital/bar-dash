import { afterEach, describe, expect, it, vi } from 'vitest'
import { addDays, nowIn, weekNumber, weekOf } from '@/features/roster/dates'

afterEach(() => {
  vi.useRealTimers()
})

describe('addDays', () => {
  it('goes to the next month and year', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('also works on the days that the clock changes', () => {
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26')
  })
})

describe('weekOf', () => {
  it('is Monday to Sunday', () => {
    const week = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']

    expect(weekOf('2026-12-04')).toEqual(week)
    expect(weekOf('2026-11-30')).toEqual(week)
    expect(weekOf('2026-12-06')).toEqual(week)
  })
})

describe('weekNumber', () => {
  it.each([
    ['2026-12-04', 49],
    ['2026-01-01', 1],
    // The last days of a year can be in week 1 of the next year, and the first days in week 53 of the last year
    ['2025-12-29', 1],
    ['2027-01-03', 53],
    ['2027-01-04', 1],
  ])('%s is in week %i', (day, week) => {
    expect(weekNumber(day)).toBe(week)
  })
})

describe('nowIn', () => {
  it('is the clock of the bar, and not of your computer', () => {
    vi.useFakeTimers({ now: new Date('2026-12-04T23:30:00Z') })

    expect(nowIn('Europe/Amsterdam')).toBe('2026-12-05 00:30')
    expect(nowIn('America/New_York')).toBe('2026-12-04 18:30')
  })
})
