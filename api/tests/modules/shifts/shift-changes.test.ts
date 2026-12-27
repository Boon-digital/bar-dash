import { describe, expect, it } from 'vitest'
import type { ToldShift } from '@bardash/shared'
import { changesBetween } from '../../../src/modules/shifts/shift-changes.ts'

const now = '2026-12-02 12:00'

const shift = (change: Partial<ToldShift> = {}): ToldShift => ({
  id: 'friday',
  date: '2026-12-04',
  startTime: '18:00',
  endTime: '23:00',
  position: { id: 'bar', name: 'Bar' },
  notes: '',
  ...change,
})

describe('changesBetween', () => {
  it('finds new, changed and cancelled shifts, in order of time', () => {
    const later = shift({ startTime: '19:00' })
    const added = shift({ id: 'added', date: '2026-12-03' })
    const gone = shift({ id: 'gone', date: '2026-12-05' })

    expect(changesBetween([shift(), gone], [later, added], now)).toEqual([
      { kind: 'new', shift: added },
      { kind: 'changed', before: shift(), shift: later },
      { kind: 'cancelled', shift: gone },
    ])
  })

  it('counts another note, but not a new name for the position', () => {
    expect(changesBetween([shift()], [shift({ notes: 'Bring your keys' })], now)).toHaveLength(1)
    expect(changesBetween([shift()], [shift({ position: { id: 'bar', name: 'Main bar' } })], now)).toEqual([])
  })

  it('leaves out what is over, but not a past shift that moved to a day to come', () => {
    const over = shift({ date: '2026-12-01' })

    expect(changesBetween([], [over], now)).toEqual([])
    expect(changesBetween([over], [], now)).toEqual([])
    expect(changesBetween([over], [{ ...over, notes: 'Left early' }], now)).toEqual([])
    expect(changesBetween([over], [shift()], now)).toHaveLength(1)
  })
})
