import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { can, nowIn, weekOf, type HoursOwner, type Shift, type User } from '@bardash/shared'
import { weekQuery } from '@/features/opening-hours/api'
import { positionsQuery } from '@/features/positions/api'
import { openingExceptionsQuery, peopleToPlanQuery, shiftsQuery } from './api'
import { toRosterShifts, type Roster, type RosterPerson } from './roster'
import { inOrder, useRowOrder } from './table/row-order'

// Loads everything for the week that this day is in. Without a day it is this week.
// Also for the Day view: the hours next to a name are those of the whole week
export function useRoster(currentUser: User, timezone: string, day?: string) {
  const canManage = can(currentUser.role, 'roster.manage')
  const now = nowIn(timezone)
  const today = now.slice(0, 10)
  const days = weekOf(day ?? today)
  const [monday, sunday] = [days[0]!, days[6]!]
  // In a week in the past you also want to see who was sick then
  const from = monday < today ? monday : today

  // Keep what you see while the next week is loading, so the page does not jump
  const shifts = useQuery({ ...shiftsQuery(monday, sunday), placeholderData: keepPreviousData })
  const people = useQuery({ ...peopleToPlanQuery(from), enabled: canManage, placeholderData: keepPreviousData })
  const openingWeek = useQuery(weekQuery)
  const exceptions = useQuery({ ...openingExceptionsQuery(from), placeholderData: keepPreviousData })
  const positions = useQuery(positionsQuery)
  const rowOrder = useRowOrder()

  const queries = [shifts, people, openingWeek, exceptions, positions]
  // When only loading it again fails, you keep what you see. Otherwise an open dialog would suddenly be gone
  const failed = queries.filter((query) => query.isError && query.data === undefined)
  const error = failed[0]?.error
  const retry = () => failed.forEach((query) => void query.refetch())
  const isLoaded = shifts.data && openingWeek.data && exceptions.data && positions.data && (people.data || !canManage)

  if (!isLoaded) return { error, retry, roster: undefined, moveRow: () => {} }

  // What is still there from the previous week is not for these days
  const shiftsOfWeek = shifts.data.filter((shift) => days.includes(shift.date))
  const withoutShifts = {
    now,
    today,
    days,
    // Managers can drag the names into their own order. The staff see A–Z
    people: canManage
      ? inOrder(peopleToPlan(people.data ?? [], shiftsOfWeek), rowOrder.order)
      : colleagues(currentUser, shiftsOfWeek),
    positions: positions.data,
    openingHours: { week: openingWeek.data, exceptions: exceptions.data },
    canManage,
  }
  const roster: Roster = { ...withoutShifts, shifts: toRosterShifts(shiftsOfWeek, withoutShifts) }

  function moveRow(personId: string, to: number) {
    rowOrder.move(
      roster.people.map((person) => person.id),
      personId,
      to,
    )
  }

  return { error, retry, roster, moveRow }
}

// Everyone, and the people who left but still have a shift
function peopleToPlan(people: HoursOwner[], shifts: Shift[]) {
  const current = people.map(({ id, name, week, exceptions }) => ({
    id,
    name,
    availability: { week, exceptions },
    hasLeft: false,
  }))
  const left = shifts
    .map((shift) => shift.person)
    .filter((person) => !people.some((other) => other.id === person.id))
    .map((person) => ({ ...person, hasLeft: true }))

  return byName([...current, ...left])
}

// The staff can't ask for the list of people: they see everyone who works this week, and always themselves
function colleagues(currentUser: User, shifts: Shift[]) {
  const people = [{ id: currentUser.id, name: currentUser.name }, ...shifts.map((shift) => shift.person)]

  return byName(people.map(({ id, name }) => ({ id, name, hasLeft: false })))
}

// Everyone once, sorted
function byName(people: RosterPerson[]) {
  const once = new Map(people.map((person) => [person.id, person]))

  return [...once.values()].sort((a, b) => a.name.localeCompare(b.name))
}
