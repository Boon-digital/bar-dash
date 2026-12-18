import { describe, expect, it } from 'vitest'
import type { HoursDay } from '@bardash/shared'
import { hoursOn } from '@/features/hours/hours'
import { friday, saturday, testException } from '../roster/roster-data'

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
