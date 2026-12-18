import { describe, expect, it } from 'vitest'
import { dayRange, firstInView, hourStartsIn, leftAndWidth } from '@/features/roster/day/day-range'
import { drawHours, moveHours, resizeHours } from '@/features/roster/day/drag-math'
import { scrollStep } from '@/features/roster/use-drag'
import { testShift } from '../roster-data'

const hours = (startTime: string, endTime: string) => ({ startTime, endTime })
const at = (hour: number, minutes = 0) => hour * 60 + minutes
// 12:00 until 04:00 at night
const range = { start: at(12), end: at(28) }

describe('dayRange', () => {
  const open = [hours('16:00', '02:00')]

  it('has room around the opening hours', () => {
    expect(dayRange(open, [])).toEqual(range)
  })

  it('gets wider for a shift outside of that, in whole hours', () => {
    expect(dayRange(open, [testShift({ startTime: '09:30', endTime: '17:00' })])).toEqual({ start: at(9), end: at(28) })
    expect(dayRange(open, [testShift({ startTime: '20:00', endTime: '04:15' })])).toEqual({
      start: at(12),
      end: at(29),
    })
  })

  it('never starts before midnight, and has its own hours when the bar is closed', () => {
    expect(dayRange([hours('02:00', '10:00')], [])).toEqual({ start: 0, end: at(12) })
    expect(dayRange([], [])).toEqual({ start: at(8), end: at(24) })
  })

  it('has at least as many hours as you want to see: first earlier, and after that later', () => {
    expect(dayRange(open, [], 12)).toEqual(range)
    expect(dayRange(open, [], 18)).toEqual({ start: at(10), end: at(28) })
    expect(dayRange([hours('02:00', '10:00')], [], 18)).toEqual({ start: 0, end: at(18) })
  })

  it('opens one hour before the bar does', () => {
    expect(firstInView(open, range)).toBe(at(15))
    expect(firstInView([hours('00:00', '10:00')], { start: 0, end: at(12) })).toBe(0)
    expect(firstInView([], { start: at(8), end: at(24) })).toBe(at(8))
  })

  it('has one column per hour, and places a shift in percent', () => {
    expect(hourStartsIn(range)).toHaveLength(16)
    expect(leftAndWidth({ start: at(16), end: at(24) }, range)).toEqual({ left: '25%', width: '50%' })
  })
})

describe('moveHours', () => {
  it('moves in steps of 15 minutes and stays just as long', () => {
    expect(moveHours(hours('17:00', '23:00'), 65, range)).toEqual(hours('18:00', '00:00'))
    expect(moveHours(hours('17:00', '01:00'), -25, range)).toEqual(hours('16:30', '00:30'))
  })

  it('stays on the screen', () => {
    expect(moveHours(hours('17:00', '23:00'), -999, range)).toEqual(hours('12:00', '18:00'))
    expect(moveHours(hours('17:00', '23:00'), 999, range)).toEqual(hours('22:00', '04:00'))
  })

  it('starts before midnight, because the shift belongs to that day', () => {
    expect(moveHours(hours('20:00', '22:00'), 999, range)).toEqual(hours('23:45', '01:45'))
  })
})

describe('resizeHours', () => {
  it('only changes one side', () => {
    expect(resizeHours(hours('17:00', '23:00'), 'start', -60, range)).toEqual(hours('16:00', '23:00'))
    expect(resizeHours(hours('17:00', '23:00'), 'end', 120, range)).toEqual(hours('17:00', '01:00'))
  })

  it('always keeps 15 minutes', () => {
    expect(resizeHours(hours('17:00', '23:00'), 'start', 999, range)).toEqual(hours('22:45', '23:00'))
    expect(resizeHours(hours('17:00', '23:00'), 'end', -999, range)).toEqual(hours('17:00', '17:15'))
  })

  it('starts before midnight, also when it ends late', () => {
    expect(resizeHours(hours('17:00', '03:00'), 'start', 999, range)).toEqual(hours('23:45', '03:00'))
  })

  it('never gets 24 hours long, because then the start and the end are the same', () => {
    const wide = { start: 0, end: at(30) }

    expect(resizeHours(hours('02:00', '23:00'), 'end', 999, wide)).toEqual(hours('02:00', '01:45'))
    expect(resizeHours(hours('05:00', '03:00'), 'start', -999, wide)).toEqual(hours('03:15', '03:00'))
  })
})

describe('drawHours', () => {
  it('works in both directions', () => {
    expect(drawHours(at(17, 5), at(22, 50), range)).toEqual(hours('17:00', '22:45'))
    expect(drawHours(at(22, 50), at(17, 5), range)).toEqual(hours('17:00', '22:45'))
  })

  it('always has 15 minutes, and stays on the screen', () => {
    expect(drawHours(at(17), at(17, 2), range)).toEqual(hours('17:00', '17:15'))
    expect(drawHours(at(20), at(40), range)).toEqual(hours('20:00', '04:00'))
    expect(drawHours(at(26), at(27), range)).toEqual(hours('23:45', '03:00'))
  })
})

describe('scrollStep', () => {
  // The hours are between 200 and 1000 on the screen, and you press in the middle
  const step = (x: number, pressedX = 600) => scrollStep(x, pressedX, 200, 1000)

  it('only scrolls near a side, and faster when you are closer', () => {
    expect(step(700)).toBe(0)
    expect(step(976)).toBe(5)
    expect(step(1000)).toBe(10)
    expect(step(1200)).toBe(10)
    expect(step(224)).toBe(-5)
    expect(step(100)).toBe(-10)
  })

  it('does not scroll when you pick something up that is already at the side', () => {
    expect(step(980, 990)).toBe(0)
    expect(step(220, 210)).toBe(0)
  })
})
