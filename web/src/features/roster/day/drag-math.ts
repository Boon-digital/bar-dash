import { DAY, toSpan, toTime, type Hours, type Span } from '@bardash/shared'

// `minutes`: how far the mouse moved, or where it is. `range`: you can't drag outside it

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

export function moveHours(hours: Hours, minutes: number, range: Span): Hours {
  const { start, end } = toSpan(hours)
  const length = end - start
  const newStart = clamp(start + toStep(minutes), range.start, Math.min(LAST_START, range.end - length))

  return toHours({ start: newStart, end: newStart + length })
}

export function resizeHours(hours: Hours, side: 'start' | 'end', minutes: number, range: Span): Hours {
  const { start, end } = toSpan(hours)

  if (side === 'start') {
    const earliest = Math.max(range.start, end - LONGEST)
    const latest = Math.min(LAST_START, end - STEP)

    return toHours({ start: clamp(start + toStep(minutes), earliest, latest), end })
  }

  return toHours({ start, end: clamp(end + toStep(minutes), start + STEP, Math.min(range.end, start + LONGEST)) })
}

export function drawHours(from: number, to: number, range: Span): Hours {
  const start = clamp(toStep(Math.min(from, to)), range.start, LAST_START)
  const end = clamp(toStep(Math.max(from, to)), start + STEP, Math.min(range.end, start + LONGEST))

  return toHours({ start, end })
}
