import { and, eq, gte, lt, sql } from 'drizzle-orm'
import { company, positions, shifts, users } from '@bardash/shared'
import type { Db } from '../../db/index.ts'

// Postgres converts to the bar's clock: it knows summer time
const startOnClock = sql`${shifts.startsAt} at time zone ${company.timezone}`
const endOnClock = sql`${shifts.endsAt} at time zone ${company.timezone}`

const fields = {
  id: shifts.id,
  person: { id: users.id, name: users.name },
  position: { id: positions.id, name: positions.name, color: positions.color },
  date: sql<string>`to_char(${startOnClock}, 'YYYY-MM-DD')`,
  startTime: sql<string>`to_char(${startOnClock}, 'HH24:MI')`,
  endTime: sql<string>`to_char(${endOnClock}, 'HH24:MI')`,
  status: shifts.status,
  notes: shifts.notes,
}

// No notDeleted: an old shift still shows who worked.
// The company has one row, so the cross join only adds its timezone
export function selectShifts(from: Db) {
  return from
    .select(fields)
    .from(shifts)
    .innerJoin(users, eq(users.id, shifts.userId))
    .innerJoin(positions, eq(positions.id, shifts.positionId))
    .crossJoin(company)
}

// Only inside selectShifts: it needs the company timezone
export function startsBetween(from: string, to: string) {
  return and(
    gte(shifts.startsAt, sql`${from}::timestamp at time zone ${company.timezone}`),
    // Before midnight at the end of the last day
    lt(shifts.startsAt, sql`(${to}::date + 1)::timestamp at time zone ${company.timezone}`),
  )
}
