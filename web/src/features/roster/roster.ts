import {
  addDays,
  gaps,
  overlap,
  spanFrom,
  toSpan,
  type Hours,
  type Position,
  type Shift,
  type ShiftStatus,
  type Span,
} from '@bardash/shared'
import { hoursOn, isNextDay, isSickReason, type HoursSource } from '@/features/hours/hours'

export interface RosterPerson {
  id: string
  name: string
  // Only managers get this
  availability?: HoursSource
  // Left, but still has a shift this week
  hasLeft: boolean
}

// Worked out once when the roster loads (toRosterShifts)
export interface RosterShift extends Shift {
  // From an exception that day, not saved in the shift
  isSick: boolean
  isOver: boolean
  // Empty for the staff
  problems: Problem[]
}

export interface Roster {
  now: string
  today: string
  days: string[]
  people: RosterPerson[]
  shifts: RosterShift[]
  positions: Position[]
  openingHours: HoursSource
  canManage: boolean
}

export interface Place extends Hours {
  userId: string
  date: string
}

export function placeOf(shift: Shift): Place {
  return { userId: shift.person.id, date: shift.date, startTime: shift.startTime, endTime: shift.endTime }
}

interface WarningContext {
  people: RosterPerson[]
  shifts: Shift[]
  openingHours: HoursSource
}

export function toRosterShifts(shifts: Shift[], roster: Omit<Roster, 'shifts'>): RosterShift[] {
  const context = { ...roster, shifts }

  return shifts.map((shift) => {
    const place = placeOf(shift)
    const over = isOver(shift, roster.now)

    return {
      ...shift,
      isSick: isSick(place, roster.people),
      isOver: over,
      problems: roster.canManage ? warningsOf(place, context, { id: shift.id, isOver: over }) : [],
    }
  })
}

export function isOver(shift: Shift, now: string) {
  const endDate = isNextDay(shift) ? addDays(shift.date, 1) : shift.date

  return `${endDate} ${shift.endTime}` <= now
}

// ---------- Sick and warnings ----------

export function isSick(place: Pick<Place, 'userId' | 'date'>, people: RosterPerson[]) {
  const availability = people.find((person) => person.id === place.userId)?.availability

  if (!availability) return false

  const { hours, exception } = hoursOn(availability, place.date)

  return hours.length === 0 && exception !== undefined && isSickReason(exception)
}

export type Problem =
  | { kind: 'left' }
  | { kind: 'unavailable'; reason: string }
  | { kind: 'outsideAvailability'; hours: Hours[] }
  | { kind: 'overlap'; other: Shift }
  | { kind: 'closed' }
  | { kind: 'outsideOpeningHours'; hours: Hours[] }

// None when the shift is over or the person is sick
export function warningsOf(place: Place, context: WarningContext, shift?: { id: string; isOver: boolean }) {
  if (shift?.isOver || isSick(place, context.people)) return []

  return findProblems(place, context, shift?.id)
}

// `id`: the shift itself, so it does not clash with itself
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

const aboutPerson: Problem['kind'][] = ['left', 'unavailable', 'outsideAvailability', 'overlap']

export function isAvailable(place: Place, context: WarningContext, id?: string) {
  return !findProblems(place, context, id).some((problem) => aboutPerson.includes(problem.kind))
}

// ---------- Counting ----------

export function countPeople(shifts: Shift[]) {
  return new Set(shifts.map((shift) => shift.person.id)).size
}

export function countHours(shifts: Shift[]) {
  const minutes = shifts.map(toSpan).reduce((total, span) => total + span.end - span.start, 0)

  return minutes / 60
}

export function shiftsDuring(shifts: Shift[], span: Span) {
  return shifts.filter((shift) => overlap(toSpan(shift), span))
}

// Overlapping shifts of one person go below each other, in lanes
export function toLanes<T extends Hours>(shifts: T[]) {
  const lanes: T[][] = []

  for (const shift of shifts) {
    const free = lanes.find((lane) => toSpan(lane.at(-1)!).end <= toSpan(shift).start)

    if (free) free.push(shift)
    else lanes.push([shift])
  }

  return lanes
}

// Their last shift's position: people often do the same
export function lastPosition(userId: string, { shifts, positions }: { shifts: Shift[]; positions: Position[] }) {
  const last = shifts.filter((shift) => shift.person.id === userId).at(-1)

  return positions.find((position) => position.id === last?.position.id)?.id ?? ''
}

export function positionsToCount({ positions, shifts }: { positions: Position[]; shifts: Shift[] }) {
  const all = new Map(
    [...shifts.map((shift) => shift.position), ...positions].map((position) => [position.id, position]),
  )

  return [...all.values()].sort((a, b) => a.name.localeCompare(b.name))
}

// ---------- What a shift looks like ----------

export interface ShiftLook extends Place {
  position?: Position
  status: ShiftStatus
}

export function lookOf(shift: Shift, place = placeOf(shift)): ShiftLook {
  return { ...place, position: shift.position, status: shift.status }
}
