import { date, jsonb, primaryKey, timestamp, uuid } from 'drizzle-orm/pg-core'
import type { ToldShift } from '../shift.ts'
import { pgTable } from './columns.ts'
import { users } from './users.ts'

// What the last sent email told someone about one week. No row = never emailed about that week.
// A copy of the shifts, not their ids: the shifts themselves change afterwards
export const toldWeeks = pgTable(
  'told_weeks',
  {
    userId: uuid()
      .notNull()
      .references(() => users.id),
    weekStart: date().notNull(),
    shifts: jsonb().$type<ToldShift[]>().notNull(),
    toldAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.weekStart] })],
)
