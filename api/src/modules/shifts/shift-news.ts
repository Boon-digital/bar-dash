import { weekOf, type Shift } from '@bardash/shared'
import type { EmailLine, Mark } from './week-email.ts'

export interface WeekNews {
  userId: string
  weekStart: string
  marks: Map<string, Mark>
  cancelled: EmailLine[]
}

export function newsAboutPublish(published: Shift[]): WeekNews[] {
  const news = new Map<string, WeekNews>()

  for (const shift of published) {
    const weekStart = weekOf(shift.date)[0]!
    const key = `${shift.person.id} ${weekStart}`
    const item = news.get(key) ?? { userId: shift.person.id, weekStart, marks: new Map(), cancelled: [] }
    item.marks.set(shift.id, { kind: 'new' })
    news.set(key, item)
  }

  return [...news.values()]
}

// `before`/`after`: what the staff saw and see. null = draft or deleted
export function newsAboutChange(before: Shift | null, after: Shift | null): WeekNews[] {
  if (before && after && before.person.id === after.person.id) {
    if (isSame(before, after)) return []

    return [newsFor(after, { kind: 'changed', before: lineOf(before) })]
  }

  const news: WeekNews[] = []

  if (before) {
    news.push({
      userId: before.person.id,
      weekStart: weekOf(before.date)[0]!,
      marks: new Map(),
      cancelled: [lineOf(before)],
    })
  }

  if (after) news.push(newsFor(after, { kind: 'new' }))

  return news
}

export function lineOf(shift: Shift): EmailLine {
  return {
    date: shift.date,
    startTime: shift.startTime,
    endTime: shift.endTime,
    position: shift.position.name,
    notes: shift.notes,
  }
}

function newsFor(shift: Shift, mark: Mark): WeekNews {
  return {
    userId: shift.person.id,
    weekStart: weekOf(shift.date)[0]!,
    marks: new Map([[shift.id, mark]]),
    cancelled: [],
  }
}

function isSame(before: Shift, after: Shift) {
  return (
    before.date === after.date &&
    before.startTime === after.startTime &&
    before.endTime === after.endTime &&
    before.position.id === after.position.id &&
    before.notes === after.notes
  )
}
