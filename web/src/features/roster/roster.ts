import { addDays, type Position, type Shift, type ShiftStatus } from '@bardash/shared'
import { hoursOn, isNextDay, isSickReason, type Hours, type HoursSource } from '@/features/hours/hours'
import { gaps, overlap, spanFrom, toSpan, type Span } from '@/features/hours/time'

// The roster: who works when, and the rules about it. The time math is in features/hours

// One row of the roster
export interface RosterPerson {
  id: string
  name: string
  // When they can work. Only managers get this
  availability?: HoursSource
  // They do not work here any more, but still have a shift in this week
  hasLeft: boolean
}

// A shift, with what the roster knows about it. Worked out once, when the roster loads (toRosterShifts),
// so the views and the dialog never have to work it out again
export interface RosterShift extends Shift {
  // Its person has an exception with the reason sick that day. It is not saved in the shift
  isSick: boolean
  // It has ended: only the note can still change
  isOver: boolean
  // Why it may be a mistake. Empty for the staff, and when there is nothing to decide any more (see warningsOf)
  problems: Problem[]
}

// Everything the Week and the Day view need
export interface Roster {
  // On the clock of the bar, e.g. "2026-12-24 18:05"
  now: string
  today: string
  // Monday to Sunday
  days: string[]
  people: RosterPerson[]
  // Of these seven days, in the order they start
  shifts: RosterShift[]
  positions: Position[]
  openingHours: HoursSource
  // False for the staff: they can only look
  canManage: boolean
}

// Who works when. Dragging only changes these four
export interface Place extends Hours {
  userId: string
  date: string
}

export function placeOf(shift: Shift): Place {
  return { userId: shift.person.id, date: shift.date, startTime: shift.startTime, endTime: shift.endTime }
}

// What the warnings look at. The shifts can be of another week too: in the dialog you can pick a date there
interface WarningContext {
  people: RosterPerson[]
  shifts: Shift[]
  openingHours: HoursSource
}

// The shifts of the roster, each with what the roster knows about it
export function toRosterShifts(shifts: Shift[], roster: Omit<Roster, 'shifts'>): RosterShift[] {
  const context = { ...roster, shifts }

  return shifts.map((shift) => {
    const place = placeOf(shift)
    const over = isOver(shift, roster.now)

    return {
      ...shift,
      isSick: isSick(place, roster.people),
      isOver: over,
      // The managers decide, so only they get warnings
      problems: roster.canManage ? warningsOf(place, context, { id: shift.id, isOver: over }) : [],
    }
  })
}

// The API does not let you change a shift that is over, except for the note
export function isOver(shift: Shift, now: string) {
  const endDate = isNextDay(shift) ? addDays(shift.date, 1) : shift.date

  return `${endDate} ${shift.endTime}` <= now
}

// ---------- Sick and warnings ----------

// Sick when the person has an exception with that reason on that day, for the whole day
export function isSick(place: Pick<Place, 'userId' | 'date'>, people: RosterPerson[]) {
  const availability = people.find((person) => person.id === place.userId)?.availability

  if (!availability) return false

  const { hours, exception } = hoursOn(availability, place.date)

  return hours.length === 0 && exception !== undefined && isSickReason(exception)
}

// Why a shift may be a mistake. Only a warning: the manager decides
export type Problem =
  | { kind: 'left' }
  | { kind: 'unavailable'; reason: string }
  | { kind: 'outsideAvailability'; hours: Hours[] }
  | { kind: 'overlap'; other: Shift }
  | { kind: 'closed' }
  | { kind: 'outsideOpeningHours'; hours: Hours[] }

// The warnings to show for a shift in this place. None when there is nothing to decide any more: the shift is over,
// or the person is sick then. `shift` is the saved shift you are changing, if there is one
export function warningsOf(place: Place, context: WarningContext, shift?: { id: string; isOver: boolean }) {
  if (shift?.isOver || isSick(place, context.people)) return []

  return findProblems(place, context, shift?.id)
}

// All warnings, also for a shift that is over. `id` is the shift itself: that one can't be in its own way.
// Without times, for a new shift, you only get what is wrong with the whole day
export function findProblems(place: Place, { people, shifts, openingHours }: WarningContext, id?: string): Problem[] {
  const problems: Problem[] = []
  const hasTimes = place.startTime !== '' && place.endTime !== ''
  const isOutside = (hours: Hours[]) => hasTimes && gaps(hours, toSpan(place)).length > 0
  const person = people.find((other) => other.id === place.userId)

  if (person?.hasLeft) problems.push({ kind: 'left' })

  if (person?.availability) {
    const { hours, exception } = hoursOn(person.availability, place.date)

    if (hours.length === 0) problems.push({ kind: 'unavailable', reason: exception?.reason ?? '' })
    else if (isOutside(hours)) problems.push({ kind: 'outsideAvailability', hours })
  }

  const other = shifts.find(
    (shift) =>
      hasTimes &&
      shift.id !== id &&
      shift.person.id === place.userId &&
      overlap(spanFrom(place.date, shift), spanFrom(place.date, place)),
  )

  if (other) problems.push({ kind: 'overlap', other })

  const { hours } = hoursOn(openingHours, place.date)

  if (hours.length === 0) problems.push({ kind: 'closed' })
  else if (isOutside(hours)) problems.push({ kind: 'outsideOpeningHours', hours })

  return problems
}

// The warnings that are about the person. The opening hours are the same for everyone
const aboutPerson: Problem['kind'][] = ['left', 'unavailable', 'outsideAvailability', 'overlap']

// Can this person work then? Yes when there is no warning about them: they can work at that time, they are not sick,
// they did not leave, and they have no other shift then. Without times it only looks at the day
export function isAvailable(place: Place, context: WarningContext, id?: string) {
  return !findProblems(place, context, id).some((problem) => aboutPerson.includes(problem.kind))
}

// ---------- Counting ----------

// Someone with two shifts is still one person
export function countPeople(shifts: Shift[]) {
  return new Set(shifts.map((shift) => shift.person.id)).size
}

export function countHours(shifts: Shift[]) {
  const minutes = shifts.map(toSpan).reduce((total, span) => total + span.end - span.start, 0)

  return minutes / 60
}

// The shifts that are busy at some moment between these minutes
export function shiftsDuring(shifts: Shift[], span: Span) {
  return shifts.filter((shift) => overlap(toSpan(shift), span))
}

// Shifts of one person that overlap go below each other. Each lane has shifts that fit next to each other
export function toLanes<T extends Hours>(shifts: T[]) {
  const lanes: T[][] = []

  for (const shift of shifts) {
    const free = lanes.find((lane) => toSpan(lane.at(-1)!).end <= toSpan(shift).start)

    if (free) free.push(shift)
    else lanes.push([shift])
  }

  return lanes
}

// The position of their last shift, because most people often do the same
export function lastPosition(userId: string, { shifts, positions }: { shifts: Shift[]; positions: Position[] }) {
  const last = shifts.filter((shift) => shift.person.id === userId).at(-1)

  // It can be removed in the meantime
  return positions.find((position) => position.id === last?.position.id)?.id ?? ''
}

// The current positions, and the removed ones that still have a shift
export function positionsToCount({ positions, shifts }: { positions: Position[]; shifts: Shift[] }) {
  const all = new Map(
    [...shifts.map((shift) => shift.position), ...positions].map((position) => [position.id, position]),
  )

  return [...all.values()].sort((a, b) => a.name.localeCompare(b.name))
}

// ---------- What a shift looks like ----------

export interface ShiftLook extends Place {
  // Empty for a new shift that you are drawing
  position?: Position
  status: ShiftStatus
}

export function lookOf(shift: Shift, place = placeOf(shift)): ShiftLook {
  return { ...place, position: shift.position, status: shift.status }
}
