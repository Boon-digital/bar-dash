import { placeOf, type Place, type Roster, type RosterShift } from './roster'
import type { DragResult } from './use-drag'

export interface Change {
  shift?: RosterShift
  place: Place
  isDragged: boolean
}

export interface ViewProps {
  roster: Roster
  currentUserId: string
  change: Change | null
  onChange: (change: Change) => void
  onMoveRow: (personId: string, to: number) => void
}

export function dragTo(shift: RosterShift, place: Place, { people, today }: Roster): DragResult<Change> {
  const before = placeOf(shift)
  const isSame =
    place.userId === before.userId &&
    place.date === before.date &&
    place.startTime === before.startTime &&
    place.endTime === before.endTime

  if (isSame) return 'nothing'

  if (shift.isOver || place.date < today) return 'blocked'

  const hasLeft = people.some((person) => person.id === place.userId && person.hasLeft)

  if (hasLeft && place.userId !== before.userId) return 'blocked'

  return { shift, place, isDragged: true }
}
