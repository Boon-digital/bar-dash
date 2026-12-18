import { isAllDay } from '@bardash/shared'
import type { Hours } from './hours'

// Times as minutes, so you can calculate with them: how long, what overlaps, what is outside

// In minutes since midnight of the day it starts. So a time after midnight is later than one before:
// 18:00-02:00 is 1080-1560
export interface Span {
  start: number
  end: number
}

export const DAY = 24 * 60

function toMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number)

  return hours! * 60 + minutes!
}

// 1560 → "02:00"
export function toTime(minutes: number) {
  const hours = Math.floor(minutes / 60) % 24

  return `${String(hours).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

export function toSpan({ startTime, endTime }: Hours): Span {
  const start = toMinutes(startTime)
  const end = toMinutes(endTime)

  return { start, end: end <= start ? end + DAY : end }
}

// Minutes since midnight of `date`, also for hours on another day: Friday until 02:00 can overlap with Saturday 01:00
export function spanFrom(date: string, hours: Hours & { date: string }): Span {
  const { start, end } = toSpan(hours)
  const days = (Date.parse(hours.date) - Date.parse(date)) / (DAY * 60 * 1000)

  return { start: start + days * DAY, end: end + days * DAY }
}

export function overlap(a: Span, b: Span) {
  return a.start < b.end && b.start < a.end
}

// The parts of `within` that are outside these hours
export function gaps(hours: Hours[], within: Span): Span[] {
  const result: Span[] = []
  let start = within.start
  const spans = hours
    // Available all day also means after midnight: the shift of that evening just goes on
    .map((item) => (isAllDay(item) ? { start: 0, end: 2 * DAY } : toSpan(item)))
    .sort((a, b) => a.start - b.start)

  for (const span of spans) {
    result.push({ start, end: Math.min(span.start, within.end) })
    start = Math.max(start, span.end)
  }

  result.push({ start, end: within.end })

  return result.filter((gap) => gap.end > gap.start)
}
