import type { Shift } from '@bardash/shared'
import type { Hours } from '@/features/hours/hours'
import { DAY, toSpan, type Span } from '@/features/hours/time'

// For a day that the bar is closed
const closedRange: Span = { start: 8 * 60, end: DAY }

// The room around the opening hours, so you can drag a shift to an earlier or a later time
const roomBefore = 4 * 60
const roomAfter = 2 * 60

// Which hours the Day view has: the opening hours with some room, and wider if a shift falls outside that.
// Always whole hours, and at least `minHours` of them: so 18 hours on the screen are really 18 hours
export function dayRange(openingHours: Hours[], shifts: Shift[], minHours = 0): Span {
  const open = openingHours.map(toSpan)
  const base =
    open.length === 0
      ? closedRange
      : {
          start: Math.max(0, Math.min(...open.map((span) => span.start)) - roomBefore),
          end: Math.max(...open.map((span) => span.end)) + roomAfter,
        }
  const all = [base, ...shifts.map(toSpan)]

  const end = Math.ceil(Math.max(...all.map((span) => span.end)) / 60) * 60
  const earliest = Math.floor(Math.min(...all.map((span) => span.start)) / 60) * 60
  // Too short? Then first some hours before it, because nobody works in the middle of the night
  const start = Math.max(0, Math.min(earliest, end - minHours * 60))

  return { start, end: Math.max(end, start + minHours * 60) }
}

// Where the screen starts when you open a day: one hour before the bar opens. You can scroll back for the rest
export function firstInView(openingHours: Hours[], range: Span) {
  if (openingHours.length === 0) return range.start

  return Math.max(range.start, Math.min(...openingHours.map((hours) => toSpan(hours).start)) - 60)
}

// The start of every hour, in minutes: one column each
export function hourStartsIn({ start, end }: Span) {
  return Array.from({ length: (end - start) / 60 }, (_, i) => start + i * 60)
}

// Where something is in the Day view, as CSS in percent of the width. So it also fits when the screen gets wider
export function leftAndWidth(span: Span, range: Span) {
  const width = range.end - range.start
  const start = Math.max(span.start, range.start)
  const end = Math.min(span.end, range.end)

  return { left: `${((start - range.start) / width) * 100}%`, width: `${((end - start) / width) * 100}%` }
}
