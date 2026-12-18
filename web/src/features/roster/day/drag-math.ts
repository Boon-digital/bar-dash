import type { Hours } from '@/features/hours/hours'
import { DAY, toSpan, toTime, type Span } from '@/features/hours/time'

// What dragging does with the times in the Day view. `minutes` is how far the mouse has moved, or where it is.
// `range` is what you see on the screen: you can't drag outside it

// Times go in steps of 15 minutes
const STEP = 15
// A shift belongs to the day it starts, so the start stays before midnight
const LAST_START = DAY - STEP
// 24 hours would be the same time twice
const LONGEST = DAY - STEP

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}

function toStep(minutes: number) {
  return Math.round(minutes / STEP) * STEP
}

function toHours({ start, end }: Span): Hours {
  return { startTime: toTime(start), endTime: toTime(end) }
}

// The whole shift: it stays just as long
export function moveHours(hours: Hours, minutes: number, range: Span): Hours {
  const { start, end } = toSpan(hours)
  const length = end - start
  const newStart = clamp(start + toStep(minutes), range.start, Math.min(LAST_START, range.end - length))

  return toHours({ start: newStart, end: newStart + length })
}

// Only the left or the right side
export function resizeHours(hours: Hours, side: 'start' | 'end', minutes: number, range: Span): Hours {
  const { start, end } = toSpan(hours)

  if (side === 'start') {
    const earliest = Math.max(range.start, end - LONGEST)
    const latest = Math.min(LAST_START, end - STEP)

    return toHours({ start: clamp(start + toStep(minutes), earliest, latest), end })
  }

  return toHours({ start, end: clamp(end + toStep(minutes), start + STEP, Math.min(range.end, start + LONGEST)) })
}

// A new shift, from where you press the mouse to where you let go. You can also draw to the left
export function drawHours(from: number, to: number, range: Span): Hours {
  const start = clamp(toStep(Math.min(from, to)), range.start, LAST_START)
  const end = clamp(toStep(Math.max(from, to)), start + STEP, Math.min(range.end, start + LONGEST))

  return toHours({ start, end })
}
