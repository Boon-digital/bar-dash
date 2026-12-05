import { allDay, type HoursDay, type HoursException, type Position, type Shift } from '@bardash/shared'

// Used by all tests of the roster. 2026-12-04 is a Friday
export const friday = '2026-12-04'
export const saturday = '2026-12-05'

// Real ids, because the form checks them
export const bar: Position = { id: '01a241d0-8e31-7077-8176-000000000001', name: 'Bar', color: 'blue' }
export const floor: Position = { id: '01a241d0-8e31-7077-8176-000000000002', name: 'Floor', color: 'green' }

export const lisa = { id: '01a241d0-8e31-7077-8176-000000000003', name: 'Lisa' }
export const tom = { id: '01a241d0-8e31-7077-8176-000000000004', name: 'Tom' }

export const everyDay: HoursDay[] = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, ...allDay }))

export function testShift(overrides: Partial<Shift> = {}): Shift {
  return {
    id: 'shift-id',
    person: lisa,
    position: bar,
    date: friday,
    startTime: '17:00',
    endTime: '23:00',
    status: 'published',
    notes: '',
    ...overrides,
  }
}

export function testException(overrides: Partial<HoursException> = {}): HoursException {
  return {
    id: crypto.randomUUID(),
    startDate: friday,
    endDate: friday,
    startTime: null,
    endTime: null,
    reason: '',
    ...overrides,
  }
}
