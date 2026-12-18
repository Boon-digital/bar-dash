import { and, eq, gte, lt, sql } from 'drizzle-orm'
import { company, positions, shifts, users } from '@bardash/shared'
import type { Db } from '../../db/index.ts'

// Reading shifts, as the browser and the emails see them. Used by shifts.service.ts and shift-emails.ts

// The database has exact moments, people use the clock of the bar. Postgres translates between the two,
// because it knows when summer time starts and ends
const startOnClock = sql`${shifts.startsAt} at time zone ${company.timezone}`
const endOnClock = sql`${shifts.endsAt} at time zone ${company.timezone}`

// Only these fields go to the browser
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

// No notDeleted for the person and the position: an old shift still shows who worked, also when they left.
// The company has exactly one row, so the cross join only adds its timezone
export function selectShifts(from: Db) {
  return from
    .select(fields)
    .from(shifts)
    .innerJoin(users, eq(users.id, shifts.userId))
    .innerJoin(positions, eq(positions.id, shifts.positionId))
    .crossJoin(company)
}

// The shifts that start on these days, on the clock of the bar. Both days count. Only in selectShifts: it needs
// the timezone of the company
export function startsBetween(from: string, to: string) {
  return and(
    gte(shifts.startsAt, sql`${from}::timestamp at time zone ${company.timezone}`),
    // Before midnight at the end of the last day
    lt(shifts.startsAt, sql`(${to}::date + 1)::timestamp at time zone ${company.timezone}`),
  )
}
