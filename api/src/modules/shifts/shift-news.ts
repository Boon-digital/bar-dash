import { weekOf, type Shift } from '@bardash/shared'
import type { EmailLine, Mark } from './week-email.ts'

// Who has news about their week, and what it is. The input for the emails in shift-emails.ts.
// Only data in, data out, so the rules (decisions 177-179) are easy to test

export interface WeekNews {
  userId: string
  // The Monday of the week
  weekStart: string
  // Shifts the person has, by id, with what is different about them
  marks: Map<string, Mark>
  // Shifts the person had, but not any more: they show crossed out
  cancelled: EmailLine[]
}

// Everyone with a shift that was just published gets their week, with those shifts marked New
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

// One shift changed. `before` and `after` are what the staff saw and see: null when it was a draft, is a draft
// or is deleted. Lisa → Tom: Lisa lost it, and Tom has a new one (179)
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

// A shift as one line in the email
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
