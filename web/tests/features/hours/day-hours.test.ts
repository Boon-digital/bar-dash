import { describe, expect, it } from 'vitest'
import type { HoursDay } from '@bardash/shared'
import { hoursOn } from '@/features/hours/hours'
import { gaps } from '@/features/hours/time'
import { friday, saturday, testException } from '../roster/roster-data'

// The hours of one date, of the bar or of a person
const at = (hour: number, minutes = 0) => hour * 60 + minutes
const fridayNight: HoursDay = { dayOfWeek: 4, startTime: '16:00', endTime: '02:00' }

describe('hoursOn', () => {
  const week = [fridayNight]

  it('is the normal week, and nothing on the other days', () => {
    expect(hoursOn({ week, exceptions: [] }, friday).hours).toEqual([fridayNight])
    expect(hoursOn({ week, exceptions: [] }, saturday).hours).toEqual([])
  })

  it('is the exception when there is one, for the whole day', () => {
    const lunch = testException({ startTime: '12:00', endTime: '15:00' })

    expect(hoursOn({ week, exceptions: [lunch] }, friday)).toEqual({
      hours: [{ startTime: '12:00', endTime: '15:00' }],
      exception: lunch,
    })
  })

  it('says sick when someone gets sick during a holiday', () => {
    const holiday = testException({ reason: 'holiday', endDate: saturday })
    const sick = testException({ reason: 'sick' })

    expect(hoursOn({ week, exceptions: [holiday, sick] }, friday)).toEqual({ hours: [], exception: sick })
    expect(hoursOn({ week, exceptions: [holiday, sick] }, saturday)).toEqual({ hours: [], exception: holiday })
  })
})

describe('gaps', () => {
  const day = { start: at(12), end: at(28) }

  it('finds the parts before, between and after the hours', () => {
    const lunchAndDinner = [
      { startTime: '18:00', endTime: '01:00' },
      { startTime: '13:00', endTime: '15:00' },
    ]

    expect(gaps(lunchAndDinner, day)).toEqual([
      { start: at(12), end: at(13) },
      { start: at(15), end: at(18) },
      { start: at(25), end: at(28) },
    ])
  })

  it('is everything without hours, and nothing when it is all day', () => {
    expect(gaps([], day)).toEqual([day])
    expect(gaps([{ startTime: '00:00', endTime: '00:00' }], day)).toEqual([])
  })
})
