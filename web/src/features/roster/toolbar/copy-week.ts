import { addDays, type DraftInput, type Shift } from '@bardash/shared'
import { findProblems, isOver, placeOf, type Problem, type Roster } from '../roster'

// Same rules as the warnings, so the dialog and the roster agree

// Of the warnings, only outside opening hours does not stop it
export type SkipReason = Problem | { kind: 'over' } | { kind: 'positionRemoved' }

export interface CopyPlan {
  copies: DraftInput[]
  skipped: { shift: Shift; reason: SkipReason }[]
}

// When two get in each other's way, the first one is copied
export function planCopy(lastWeek: Shift[], roster: Roster): CopyPlan {
  const copies: Shift[] = []
  const skipped: CopyPlan['skipped'] = []

  for (const shift of lastWeek) {
    const copy: Shift = { ...shift, id: `copy-${shift.id}`, date: addDays(shift.date, 7), status: 'draft' }
    // Last week too: its Sunday night can run into Monday
    const reason = whyNotCopied(copy, roster, [...lastWeek, ...roster.shifts, ...copies])

    if (reason) skipped.push({ shift: copy, reason })
    else copies.push(copy)
  }

  return { copies: copies.map(toDraft), skipped }
}

function whyNotCopied(copy: Shift, roster: Roster, shifts: Shift[]): SkipReason | undefined {
  if (isOver(copy, roster.now)) return { kind: 'over' }

  const person = roster.people.find((other) => other.id === copy.person.id)

  if (!person || person.hasLeft) return { kind: 'left' }

  if (!roster.positions.some((position) => position.id === copy.position.id)) return { kind: 'positionRemoved' }

  return findProblems(placeOf(copy), { ...roster, shifts }, copy.id).find(
    (problem) => problem.kind !== 'outsideOpeningHours',
  )
}

function toDraft({ person, position, date, startTime, endTime, notes }: Shift): DraftInput {
  return { userId: person.id, positionId: position.id, date, startTime, endTime, notes }
}
