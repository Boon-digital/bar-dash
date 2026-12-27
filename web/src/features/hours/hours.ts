import {
  isAllDay,
  weekdayOf,
  type Hours,
  type HoursDay,
  type HoursException,
  type HoursExceptionInput,
} from '@bardash/shared'

// Also the name of its text group in src/locales/
export type HoursKind = 'openingHours' | 'availability'

export function hasNames(kind: HoursKind) {
  return kind === 'availability'
}

// 0 = Monday
export const weekdays = [0, 1, 2, 3, 4, 5, 6]

export const firstTimes: Hours = { startTime: '16:00', endTime: '00:00' }

export const times = Array.from({ length: 24 * 4 }, (_, i) => {
  const hours = String(Math.floor(i / 4)).padStart(2, '0')
  const minutes = String((i % 4) * 15).padStart(2, '0')

  return `${hours}:${minutes}`
})

// Closing times: after opening, then the next day. Not the opening time itself (zero minutes)
export function closingTimes(startTime: string) {
  if (startTime === '') return times

  const start = times.indexOf(startTime)

  return [...times.slice(start + 1), ...times.slice(0, start)]
}

export function isNextDay({ startTime, endTime }: Hours) {
  return endTime < startTime
}

// Only a person can be available all day. For the bar 00:00-00:00 is a mistake
export function isWholeDay(kind: HoursKind, hours: Hours | null) {
  return kind === 'availability' && hours !== null && isAllDay(hours)
}

// "closed" is also: can't work
export type HoursChoice = 'allDay' | 'setHours' | 'closed'

export function choicesOf(kind: HoursKind): HoursChoice[] {
  return kind === 'availability' ? ['allDay', 'setHours', 'closed'] : ['setHours', 'closed']
}

export function choiceOf(kind: HoursKind, hours: Hours | null): HoursChoice {
  if (!hours) return 'closed'

  return isWholeDay(kind, hours) ? 'allDay' : 'setHours'
}

// Can't be picked, but happens when you change the first time
export function isSameTime(kind: HoursKind, hours: Hours | null) {
  return hours !== null && hours.startTime === hours.endTime && !isWholeDay(kind, hours)
}

export function normalHours(week: HoursDay[], dayOfWeek: number): Hours | null {
  const day = week.find((other) => other.dayOfWeek === dayOfWeek)

  return day ? { startTime: day.startTime, endTime: day.endTime } : null
}

// null = closed on that day
export function changeDay(week: HoursDay[], dayOfWeek: number, hours: Hours | null): HoursDay[] {
  const others = week.filter((day) => day.dayOfWeek !== dayOfWeek)

  return hours ? [...others, { dayOfWeek, ...hours }].sort((a, b) => a.dayOfWeek - b.dayOfWeek) : others
}

export function exceptionHours({ startTime, endTime }: HoursExceptionInput): Hours | null {
  return startTime && endTime ? { startTime, endTime } : null
}

// JavaScript weeks start on Sunday, ours on Monday
export { weekdayOf } from '@bardash/shared'

// ---------- The hours of one date ----------

export interface HoursSource {
  week: HoursDay[]
  exceptions: HoursException[]
}

export interface DayHours {
  hours: Hours[]
  exception?: HoursException
}

export function hoursOn({ week, exceptions }: HoursSource, date: string): DayHours {
  const onDate = exceptions.filter((exception) => exception.startDate <= date && date <= exception.endDate)
  const closed = onDate.filter((exception) => exceptionHours(exception) === null)

  // Sick during a holiday: sick wins
  if (closed.length > 0) return { hours: [], exception: closed.find(isSickReason) ?? closed[0] }

  if (onDate.length > 0) {
    return { hours: onDate.map(exceptionHours).filter((hours) => hours !== null), exception: onDate[0] }
  }

  return { hours: week.filter((day) => day.dayOfWeek === weekdayOf(date)) }
}

export function isSickReason(exception: HoursException) {
  return exception.reason === 'sick'
}

// Real times, never all day: first those of the day itself, then of another day
export function suggestHours(kind: HoursKind, week: HoursDay[], dayOfWeek: number): Hours {
  const days = [dayOfWeek, ...weekdays].map((day) => normalHours(week, day))

  return days.find((hours) => hours !== null && !isWholeDay(kind, hours)) ?? firstTimes
}
