import type { HoursDay, HoursException, Position, Shift, ShiftStatus } from '@bardash/shared'
import { isAllDay } from '@bardash/shared'
import { exceptionHours, weekdayOf, type Hours } from '@/features/hours/hours'
import { addDays } from './dates'

// The normal week and the exceptions, of the bar or of a person
export interface HoursSource {
  week: HoursDay[]
  exceptions: HoursException[]
}

// One row of the roster
export interface RosterPerson {
  id: string
  name: string
  // When they can work. Only managers get this
  availability?: HoursSource
  // They do not work here any more, but still have a shift in this week
  hasLeft: boolean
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
  shifts: Shift[]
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

// ---------- Time ----------

// In minutes since midnight of the day it starts. So a time after midnight is later than one before:
// 18:00-02:00 is 1080-1560
export interface Span {
  start: number
  end: number
}

export const DAY = 24 * 60

export function toMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number)

  return hours! * 60 + minutes!
}

// 1560 → "02:00"
export function toTime(minutes: number) {
  const hours = Math.floor(minutes / 60) % 24

  return `${String(hours).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

export function toSpan({ startTime, endTime }: Hours): Span {
  const start = toMinutes(startTime)
  const end = toMinutes(endTime)

  return { start, end: end <= start ? end + DAY : end }
}

function overlap(a: Span, b: Span) {
  return a.start < b.end && b.start < a.end
}

// The API does not let you change a shift that is over, except for the note
export function isOver(shift: Shift, now: string) {
  const endDate = shift.endTime < shift.startTime ? addDays(shift.date, 1) : shift.date

  return `${endDate} ${shift.endTime}` <= now
}

// ---------- The hours of a day ----------

export interface DayHours {
  // Two when there is a break in between. Empty = the bar is closed, or someone can't work
  hours: Hours[]
  // Why it is not the normal week
  exception?: HoursException
}

// An exception replaces the whole day of the normal week
export function hoursOn({ week, exceptions }: HoursSource, date: string): DayHours {
  const onDate = exceptions.filter((exception) => exception.startDate <= date && date <= exception.endDate)
  const closed = onDate.filter((exception) => exceptionHours(exception) === null)

  // Someone can be sick during their holiday. Then sick is what you want to know
  if (closed.length > 0) return { hours: [], exception: closed.find(isSickReason) ?? closed[0] }

  if (onDate.length > 0) {
    return { hours: onDate.map(exceptionHours).filter((hours) => hours !== null), exception: onDate[0] }
  }

  return { hours: week.filter((day) => day.dayOfWeek === weekdayOf(date)) }
}

function isSickReason(exception: HoursException) {
  return exception.reason === 'sick'
}

// The parts of `within` that are outside these hours
export function gaps(hours: Hours[], within: Span): Span[] {
  const result: Span[] = []
  let start = within.start
  const spans = hours
    // Available all day also means after midnight: the shift of that evening just goes on
    .map((item) => (isAllDay(item) ? { start: 0, end: 2 * DAY } : toSpan(item)))
    .sort((a, b) => a.start - b.start)

  for (const span of spans) {
    result.push({ start, end: Math.min(span.start, within.end) })
    start = Math.max(start, span.end)
  }

  result.push({ start, end: within.end })

  return result.filter((gap) => gap.end > gap.start)
}

// ---------- Sick and warnings ----------

// A shift is sick when its person has an exception with that reason on that day. It is not saved in the shift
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

// `id` is the shift itself: that one can't be in its own way.
// Without times, for a new shift, you only get what is wrong with the whole day
export function findProblems(
  place: Place,
  { people, shifts, openingHours }: Pick<Roster, 'people' | 'shifts' | 'openingHours'>,
  id?: string,
): Problem[] {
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
export function isAvailable(place: Place, roster: Pick<Roster, 'people' | 'shifts' | 'openingHours'>, id?: string) {
  return !findProblems(place, roster, id).some((problem) => aboutPerson.includes(problem.kind))
}

// Minutes since midnight of `date`, also for a shift on another day: Friday until 02:00 can overlap with Saturday 01:00
function spanFrom(date: string, place: Hours & { date: string }): Span {
  const { start, end } = toSpan(place)
  const days = (Date.parse(place.date) - Date.parse(date)) / (DAY * 60 * 1000)

  return { start: start + days * DAY, end: end + days * DAY }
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
export function toLanes(shifts: Shift[]) {
  const lanes: Shift[][] = []

  for (const shift of shifts) {
    const free = lanes.find((lane) => toSpan(lane.at(-1)!).end <= toSpan(shift).start)

    if (free) free.push(shift)
    else lanes.push([shift])
  }

  return lanes
}

// The position of their last shift, because most people often do the same
export function lastPosition(userId: string, { shifts, positions }: Pick<Roster, 'shifts' | 'positions'>) {
  const last = shifts.filter((shift) => shift.person.id === userId).at(-1)

  // It can be removed in the meantime
  return positions.find((position) => position.id === last?.position.id)?.id ?? ''
}

// The current positions, and the removed ones that still have a shift
export function positionsToCount({ positions, shifts }: Pick<Roster, 'positions' | 'shifts'>) {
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
