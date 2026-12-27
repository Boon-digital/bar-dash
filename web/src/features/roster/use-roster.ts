import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { can, nowIn, weekOf, type HoursOwner, type Shift, type User } from '@bardash/shared'
import { weekQuery } from '@/features/opening-hours/api'
import { positionsQuery } from '@/features/positions/api'
import { openingExceptionsQuery, peopleToPlanQuery, shiftsQuery, weekStatusQuery } from './api'
import { toRosterShifts, type Roster, type RosterPerson } from './roster'
import { inOrder, useRowOrder } from './row-order'

export function useRoster(currentUser: User, timezone: string, day?: string) {
  const canManage = can(currentUser.role, 'roster.manage')
  const now = nowIn(timezone)
  const today = now.slice(0, 10)
  const days = weekOf(day ?? today)
  const [monday, sunday] = [days[0]!, days[6]!]
  const from = monday < today ? monday : today

  // Keep the old week while the next one loads, so the page does not jump
  const shifts = useQuery({ ...shiftsQuery(monday, sunday), placeholderData: keepPreviousData })
  const people = useQuery({ ...peopleToPlanQuery(from), enabled: canManage, placeholderData: keepPreviousData })
  // No old week here: you can't undo Publish, so its button must never be about another week
  const weekStatus = useQuery({ ...weekStatusQuery(monday), enabled: canManage })
  const openingWeek = useQuery(weekQuery)
  const exceptions = useQuery({ ...openingExceptionsQuery(from), placeholderData: keepPreviousData })
  const positions = useQuery(positionsQuery)
  const rowOrder = useRowOrder()

  const queries = [shifts, people, weekStatus, openingWeek, exceptions, positions]
  // Only a failed refetch keeps the data, or an open dialog would vanish
  const failed = queries.filter((query) => query.isError && query.data === undefined)
  const error = failed[0]?.error
  const retry = () => failed.forEach((query) => void query.refetch())
  const isLoaded = shifts.data && openingWeek.data && exceptions.data && positions.data && (people.data || !canManage)

  if (!isLoaded) return { error, retry, roster: undefined, moveRow: () => {} }

  // Data of the previous week is not for these days
  const shiftsOfWeek = shifts.data.filter((shift) => days.includes(shift.date))
  const withoutShifts = {
    now,
    today,
    days,
    people: canManage
      ? inOrder(peopleToPlan(people.data ?? [], shiftsOfWeek), rowOrder.order)
      : colleagues(currentUser, shiftsOfWeek),
    positions: positions.data,
    openingHours: { week: openingWeek.data, exceptions: exceptions.data },
    canManage,
    weekStatus: weekStatus.data,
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

// Staff can't fetch the people list: they see who works this week, and themselves
function colleagues(currentUser: User, shifts: Shift[]) {
  const people = [{ id: currentUser.id, name: currentUser.name }, ...shifts.map((shift) => shift.person)]

  return byName(people.map(({ id, name }) => ({ id, name, hasLeft: false })))
}

function byName(people: RosterPerson[]) {
  const once = new Map(people.map((person) => [person.id, person]))

  return [...once.values()].sort((a, b) => a.name.localeCompare(b.name))
}
