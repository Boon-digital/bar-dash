import { describe, expect, it } from 'vitest'
import type { HoursDay } from '@bardash/shared'
import {
  countHours,
  countPeople,
  findProblems,
  gaps,
  hoursOn,
  isOver,
  isSick,
  lastPosition,
  placeOf,
  positionsToCount,
  shiftsDuring,
  toLanes,
  type HoursSource,
  type RosterPerson,
} from '@/features/roster/roster'
import { bar, everyDay, floor, friday, lisa, saturday, testException, testShift, tom } from './roster-data'

const at = (hour: number, minutes = 0) => hour * 60 + minutes
const fridayNight: HoursDay = { dayOfWeek: 4, startTime: '16:00', endTime: '02:00' }
const openingHours: HoursSource = { week: [fridayNight, { ...fridayNight, dayOfWeek: 5 }], exceptions: [] }

describe('isOver', () => {
  it('is over when it ends, also after midnight', () => {
    const shift = testShift({ startTime: '18:00', endTime: '02:00' })

    expect(isOver(shift, `${friday} 23:59`)).toBe(false)
    expect(isOver(shift, `${saturday} 01:59`)).toBe(false)
    expect(isOver(shift, `${saturday} 02:00`)).toBe(true)
  })
})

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

describe('findProblems', () => {
  const lisaCan = (availability: HoursSource): RosterPerson => ({ ...lisa, availability, hasLeft: false })
  const always = lisaCan({ week: everyDay, exceptions: [] })
  const problems = (overrides = {}, { person = always, shifts = [testShift()], open = openingHours } = {}) =>
    findProblems(
      { ...placeOf(testShift()), ...overrides },
      { people: [person], shifts, openingHours: open },
      'shift-id',
    )

  it('finds nothing when it fits', () => {
    expect(problems()).toEqual([])
    expect(problems({ startTime: '16:00', endTime: '02:00' })).toEqual([])
  })

  it('warns when someone can not work, with the reason', () => {
    const holiday = lisaCan({ week: everyDay, exceptions: [testException({ reason: 'holiday' })] })

    expect(problems({}, { person: holiday })).toEqual([{ kind: 'unavailable', reason: 'holiday' }])
    expect(problems({}, { person: lisaCan({ week: [], exceptions: [] }) })).toEqual([
      { kind: 'unavailable', reason: '' },
    ])
  })

  it('warns when someone can only work a part of it', () => {
    const untilTen = { dayOfWeek: 4, startTime: '12:00', endTime: '22:00' }

    expect(problems({}, { person: lisaCan({ week: [untilTen], exceptions: [] }) })).toEqual([
      { kind: 'outsideAvailability', hours: [untilTen] },
    ])
  })

  it('warns when someone already works then, also after midnight', () => {
    const late = testShift({ id: 'late', startTime: '18:00', endTime: '02:00' })
    const early = { date: saturday, startTime: '01:00', endTime: '05:00' }
    const open = { week: everyDay, exceptions: [] }

    expect(problems({}, { shifts: [testShift(), late] })).toEqual([{ kind: 'overlap', other: late }])
    expect(problems(early, { shifts: [late], open })).toEqual([{ kind: 'overlap', other: late }])
    // Right after each other is fine, and so is someone else
    expect(problems({ startTime: '16:00', endTime: '18:00' }, { shifts: [late] })).toEqual([])
    expect(problems({}, { shifts: [{ ...late, person: tom }] })).toEqual([])
  })

  it('warns when the bar is closed', () => {
    const christmas = { ...openingHours, exceptions: [testException({ reason: 'Christmas' })] }

    expect(problems({}, { open: christmas })).toEqual([{ kind: 'closed' }])
    expect(problems({ startTime: '15:00' })).toEqual([{ kind: 'outsideOpeningHours', hours: [fridayNight] }])
  })

  it('warns when someone has left', () => {
    expect(problems({}, { person: { ...lisa, hasLeft: true } })).toEqual([{ kind: 'left' }])
  })

  it('only looks at the whole day when you have not picked the times yet', () => {
    const noTimes = { startTime: '', endTime: '' }
    const late = testShift({ id: 'late' })

    expect(problems(noTimes, { shifts: [late] })).toEqual([])
    expect(problems(noTimes, { person: lisaCan({ week: [], exceptions: [] }) })).toHaveLength(1)
  })
})

describe('isSick', () => {
  it('needs an exception for the whole day with that reason', () => {
    const person = (overrides: object): RosterPerson[] => [
      { ...lisa, hasLeft: false, availability: { week: everyDay, exceptions: [testException(overrides)] } },
    ]
    const place = { userId: lisa.id, date: friday }

    expect(isSick(place, person({ reason: 'sick' }))).toBe(true)
    expect(isSick({ ...place, date: saturday }, person({ reason: 'sick' }))).toBe(false)
    expect(isSick(place, person({ reason: 'holiday' }))).toBe(false)
    // The staff do not get the availability, so they never see it
    expect(isSick(place, [{ ...lisa, hasLeft: false }])).toBe(false)
  })
})

describe('counting', () => {
  const early = testShift({ id: 'early', startTime: '12:00', endTime: '16:30' })
  const late = testShift({ id: 'late', startTime: '18:00', endTime: '02:00', position: floor })

  it('counts someone with two shifts once', () => {
    expect(countPeople([early, late])).toBe(1)
    expect(countPeople([early, { ...late, person: tom }])).toBe(2)
  })

  it('counts the hours, also after midnight', () => {
    expect(countHours([early, late])).toBe(12.5)
  })

  it('finds who works during an hour', () => {
    expect(shiftsDuring([early, late], { start: at(16), end: at(17) })).toEqual([early])
    expect(shiftsDuring([early, late], { start: at(17), end: at(18) })).toEqual([])
    expect(shiftsDuring([early, late], { start: at(25), end: at(26) })).toEqual([late])
  })

  it('puts shifts that overlap below each other', () => {
    const middle = testShift({ id: 'middle', startTime: '16:00', endTime: '18:00' })

    expect(toLanes([early, late])).toEqual([[early, late]])
    expect(toLanes([early, middle, late])).toEqual([[early, late], [middle]])
  })
})

describe('positions', () => {
  const shifts = [
    testShift({ position: floor }),
    testShift({ position: bar }),
    testShift({ person: tom, position: floor }),
  ]

  it('starts with the last one of that person', () => {
    expect(lastPosition(lisa.id, { shifts, positions: [bar, floor] })).toBe(bar.id)
    expect(lastPosition('someone-new', { shifts, positions: [bar, floor] })).toBe('')
    // Removed in the meantime
    expect(lastPosition(lisa.id, { shifts, positions: [floor] })).toBe('')
  })

  it('also counts a removed one that still has a shift', () => {
    expect(positionsToCount({ shifts, positions: [floor] })).toEqual([bar, floor])
    expect(positionsToCount({ shifts: [], positions: [floor, bar] })).toEqual([bar, floor])
  })
})
