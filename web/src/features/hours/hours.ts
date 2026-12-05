import { allDay, isAllDay, type HoursDay, type HoursExceptionInput } from '@bardash/shared'

// The same components show the hours of the bar and of the staff. This says which one it is.
// It is also the name of the group with their texts in src/locales/
export type HoursKind = 'openingHours' | 'availability'

// Only the staff needs a column with names. There is one bar, and its name is already on the Company page
export function hasNames(kind: HoursKind) {
  return kind === 'availability'
}

// 0 = Monday ... 6 = Sunday
export const weekdays = [0, 1, 2, 3, 4, 5, 6]

export interface Hours {
  startTime: string
  endTime: string
}

// What the two fields start with when there is nothing better
export const firstTimes: Hours = { startTime: '16:00', endTime: '00:00' }

// "00:00", "00:15", ... "23:45"
export const times = Array.from({ length: 24 * 4 }, (_, i) => {
  const hours = String(Math.floor(i / 4)).padStart(2, '0')
  const minutes = String((i % 4) * 15).padStart(2, '0')

  return `${hours}:${minutes}`
})

// The times you can close: first the ones after opening, then the ones of the next day.
// The opening time itself is not in it, because then the bar would be open for zero minutes
export function closingTimes(startTime: string) {
  // No start yet, e.g. for a new shift
  if (startTime === '') return times

  const start = times.indexOf(startTime)

  return [...times.slice(start + 1), ...times.slice(0, start)]
}

// Open at 16:00 and close at 01:00: that is the next day
export function isNextDay({ startTime, endTime }: Hours) {
  return endTime < startTime
}

// Only a person can be available all day. For the bar, 00:00-00:00 is a mistake
export function isWholeDay(kind: HoursKind, hours: Hours | null) {
  return kind === 'availability' && hours !== null && isAllDay(hours)
}

// You can't pick this, but it happens when you change the first time into the second one
export function isSameTime(kind: HoursKind, hours: Hours | null) {
  return hours !== null && hours.startTime === hours.endTime && !isWholeDay(kind, hours)
}

// The hours of one day of the normal week. null = closed
export function normalHours(week: HoursDay[], dayOfWeek: number): Hours | null {
  const day = week.find((other) => other.dayOfWeek === dayOfWeek)

  return day ? { startTime: day.startTime, endTime: day.endTime } : null
}

// An exception has two empty times when the bar is closed, or when someone can't work. null = closed
export function exceptionHours({ startTime, endTime }: HoursExceptionInput): Hours | null {
  return startTime && endTime ? { startTime, endTime } : null
}

// The day of the week of a date like "2026-12-24". JavaScript starts on Sunday, we start on Monday
export function weekdayOf(day: string) {
  return (new Date(day).getUTCDay() + 6) % 7
}

// What to start with when you switch from closed to open: the normal hours of that day, or else of another day.
// You always see them before you save
export function suggestHours(kind: HoursKind, week: HoursDay[], dayOfWeek: number): Hours {
  const otherDay = week[0]?.dayOfWeek ?? dayOfWeek

  return normalHours(week, dayOfWeek) ?? normalHours(week, otherDay) ?? (kind === 'availability' ? allDay : firstTimes)
}
