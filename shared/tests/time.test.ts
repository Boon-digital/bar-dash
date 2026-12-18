import { describe, expect, it } from 'vitest'
import { gaps, overlap, spanFrom, toSpan, toTime } from '../src/time.ts'

const at = (hour: number, minutes = 0) => hour * 60 + minutes
const hours = (startTime: string, endTime: string) => ({ startTime, endTime })

describe('toSpan', () => {
  it('makes a time after midnight later than one before it', () => {
    expect(toSpan(hours('12:00', '15:00'))).toEqual({ start: at(12), end: at(15) })
    expect(toSpan(hours('18:00', '02:00'))).toEqual({ start: at(18), end: at(26) })
  })

  it('is the whole day from midnight to midnight', () => {
    expect(toSpan(hours('00:00', '00:00'))).toEqual({ start: 0, end: at(24) })
  })
})

describe('toTime', () => {
  it('is the time on the clock, also after midnight', () => {
    expect(toTime(at(9, 15))).toBe('09:15')
    expect(toTime(at(26))).toBe('02:00')
  })
})

describe('overlap', () => {
  it('is true when each one starts before the other one ends', () => {
    expect(overlap(toSpan(hours('18:00', '02:00')), toSpan(hours('23:00', '03:00')))).toBe(true)
    expect(overlap(toSpan(hours('12:00', '15:00')), toSpan(hours('13:00', '14:00')))).toBe(true)
  })

  it('is false for the early morning of the same day: that is before the evening', () => {
    expect(overlap(toSpan(hours('18:00', '02:00')), toSpan(hours('01:00', '03:00')))).toBe(false)
  })

  it('is false when one ends at the moment the other one starts', () => {
    expect(overlap(toSpan(hours('12:00', '15:00')), toSpan(hours('15:00', '23:00')))).toBe(false)
  })
})

describe('spanFrom', () => {
  it('counts from another day, so Friday night can overlap with early Saturday', () => {
    const fridayNight = spanFrom('2026-12-19', { date: '2026-12-18', ...hours('18:00', '02:00') })

    expect(fridayNight).toEqual({ start: at(18) - at(24), end: at(2) })
    expect(overlap(fridayNight, toSpan(hours('01:00', '03:00')))).toBe(true)
  })
})

describe('gaps', () => {
  const day = { start: at(12), end: at(28) }

  it('finds the parts before, between and after the hours', () => {
    const lunchAndDinner = [hours('18:00', '01:00'), hours('13:00', '15:00')]

    expect(gaps(lunchAndDinner, day)).toEqual([
      { start: at(12), end: at(13) },
      { start: at(15), end: at(18) },
      { start: at(25), end: at(28) },
    ])
  })

  it('is everything without hours, and nothing when it is all day', () => {
    expect(gaps([], day)).toEqual([day])
    expect(gaps([hours('00:00', '00:00')], day)).toEqual([])
  })
})
