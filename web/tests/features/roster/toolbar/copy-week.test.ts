import { describe, expect, it } from 'vitest'
import { weekOf, type Shift } from '@bardash/shared'
import type { HoursSource } from '@/features/hours/hours'
import { planCopy } from '@/features/roster/toolbar/copy-week'
import { toRosterShifts, type Roster, type RosterPerson } from '@/features/roster/roster'
import { bar, everyDay, floor, lisa, testException, testShift, tom } from '../roster-data'

// Last week is the week of `friday` (4 December). We copy to the week after it, and it is Tuesday 8 December now
const nextFriday = '2026-12-11'
const always: HoursSource = { week: everyDay, exceptions: [] }
const lisaCan = (availability: HoursSource): RosterPerson => ({ ...lisa, availability, hasLeft: false })

function roster({ people = [lisaCan(always)], shifts = [] as Shift[], openingHours = always } = {}): Roster {
  const rest = {
    now: '2026-12-08 12:00',
    today: '2026-12-08',
    days: weekOf('2026-12-08'),
    people,
    positions: [bar],
    openingHours,
    canManage: true,
  }

  return { ...rest, shifts: toRosterShifts(shifts, rest) }
}

const reasons = (lastWeek: Shift[], to = roster()) => planCopy(lastWeek, to).skipped.map((item) => item.reason)

describe('planCopy', () => {
  it('copies a shift to the same day one week later, with its note', () => {
    expect(planCopy([testShift({ notes: 'You open the bar' })], roster())).toEqual({
      copies: [
        {
          userId: lisa.id,
          positionId: bar.id,
          date: nextFriday,
          startTime: '17:00',
          endTime: '23:00',
          notes: 'You open the bar',
        },
      ],
      skipped: [],
    })
  })

  it('skips a day that is over, and shows it on its new day', () => {
    const { skipped } = planCopy([testShift({ date: '2026-11-30' })], roster())

    expect(skipped).toEqual([{ shift: expect.objectContaining({ date: '2026-12-07' }), reason: { kind: 'over' } }])
  })

  it('skips someone who left, and a removed position', () => {
    expect(reasons([testShift({ person: tom }), testShift({ position: floor })])).toEqual([
      { kind: 'left' },
      { kind: 'positionRemoved' },
    ])
  })

  it('skips someone who is not available, also for a part of the shift', () => {
    const holiday = lisaCan({
      week: everyDay,
      exceptions: [testException({ startDate: nextFriday, endDate: nextFriday, reason: 'holiday' })],
    })
    const untilTen = { dayOfWeek: 4, startTime: '12:00', endTime: '22:00' }

    expect(reasons([testShift()], roster({ people: [holiday] }))).toEqual([{ kind: 'unavailable', reason: 'holiday' }])
    expect(reasons([testShift()], roster({ people: [lisaCan({ week: [untilTen], exceptions: [] })] }))).toEqual([
      { kind: 'outsideAvailability', hours: [untilTen] },
    ])
  })

  it('skips someone who already works then, also when they would get two copies', () => {
    const planned = testShift({ id: 'planned', date: nextFriday, startTime: '18:00', endTime: '20:00' })
    const late = testShift({ id: 'late', startTime: '20:00', endTime: '02:00' })

    expect(reasons([testShift()], roster({ shifts: [planned] }))).toEqual([
      { kind: 'overlap', other: expect.objectContaining({ id: 'planned' }) },
    ])
    // The first one is copied, the one after it is in its way
    expect(planCopy([testShift(), late], roster())).toMatchObject({
      copies: [{ startTime: '17:00' }],
      skipped: [{ reason: { kind: 'overlap', other: { id: 'copy-shift-id' } } }],
    })
  })

  it('skips a day that the bar is closed, but not a shift outside the opening hours', () => {
    const christmas = { week: everyDay, exceptions: [testException({ startDate: nextFriday, endDate: nextFriday })] }
    const fromSix = { week: [{ dayOfWeek: 4, startTime: '18:00', endTime: '02:00' }], exceptions: [] }

    expect(reasons([testShift()], roster({ openingHours: christmas }))).toEqual([{ kind: 'closed' }])
    expect(planCopy([testShift()], roster({ openingHours: fromSix })).copies).toHaveLength(1)
  })

  it('copies nothing from an empty week', () => {
    expect(planCopy([], roster())).toEqual({ copies: [], skipped: [] })
  })
})
