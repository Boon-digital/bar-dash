import { addDays, type DraftInput, type Shift } from '@bardash/shared'
import { findProblems, isOver, placeOf, type Problem, type Roster } from '../roster'

// Copy last week: which shifts of the week before can be copied to the week you see, and why the others can't
// (decisions 186-191). It uses the same rules as the warnings, so the dialog and the roster always agree

// Why a shift is not copied. Of the warnings only "outside the opening hours" does not stop it
export type SkipReason = Problem | { kind: 'over' } | { kind: 'positionRemoved' }

export interface CopyPlan {
  // The new drafts, for the API
  copies: DraftInput[]
  // The shifts that are not copied, already on their day in the week you see
  skipped: { shift: Shift; reason: SkipReason }[]
}

// `lastWeek`: the shifts of the week before, in the order they start. When two of them get in each other's way,
// the first one is copied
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

// The first reason, or undefined when it can be copied
function whyNotCopied(copy: Shift, roster: Roster, shifts: Shift[]): SkipReason | undefined {
  if (isOver(copy, roster.now)) return { kind: 'over' }

  const person = roster.people.find((other) => other.id === copy.person.id)

  // Not in the list: they left, and have no shift in this week
  if (!person || person.hasLeft) return { kind: 'left' }

  if (!roster.positions.some((position) => position.id === copy.position.id)) return { kind: 'positionRemoved' }

  return findProblems(placeOf(copy), { ...roster, shifts }, copy.id).find(
    (problem) => problem.kind !== 'outsideOpeningHours',
  )
}

function toDraft({ person, position, date, startTime, endTime, notes }: Shift): DraftInput {
  return { userId: person.id, positionId: position.id, date, startTime, endTime, notes }
}
