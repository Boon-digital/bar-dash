import type { Shift } from '@bardash/shared'
import { isOver, placeOf, type Place, type Roster } from './roster'
import type { DragResult } from './use-drag'

// What you are doing with a shift: the dialog opens with this, and the roster already shows it
export interface Change {
  // The shift you change. Without it, you add a new one
  shift?: Shift
  // Where it goes. For a new one, the times can still be empty
  place: Place
  // You dragged it there with the mouse. Then the roster already shows it in the new place
  isDragged: boolean
}

// What both views get from the page
export interface ViewProps {
  roster: Roster
  currentUserId: string
  // The change that is open in the dialog. Keeps the shift in its new place while you decide
  change: Change | null
  onChange: (change: Change) => void
  // A manager dragged a name to another place. `to` is the place between the rows: 0 is above the first one
  onMoveRow: (personId: string, to: number) => void
}

// The result of dragging a shift to this place. It can't go to a day in the past, and it can't go to someone who left
export function dragTo(shift: Shift, place: Place, { people, now, today }: Roster): DragResult<Change> {
  const before = placeOf(shift)
  const isSame =
    place.userId === before.userId &&
    place.date === before.date &&
    place.startTime === before.startTime &&
    place.endTime === before.endTime

  if (isSame) return 'nothing'

  // It is over: there is nothing to change any more. Only the note, in the dialog
  if (isOver(shift, now) || place.date < today) return 'blocked'

  // Someone who left can keep a shift, but not get a new one
  const hasLeft = people.some((person) => person.id === place.userId && person.hasLeft)

  if (hasLeft && place.userId !== before.userId) return 'blocked'

  return { shift, place, isDragged: true }
}
