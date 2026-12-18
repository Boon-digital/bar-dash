import { sql } from 'drizzle-orm'
import { check, index, pgEnum, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { createdAt, id, pgTable, updatedAt } from './columns.ts'
import { positions } from './positions.ts'
import { users } from './users.ts'

// cancelled = published, then deleted
export const shiftStatusEnum = pgEnum('shift_status', ['draft', 'published', 'cancelled'])

export const shifts = pgTable(
  'shifts',
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id),
    positionId: uuid()
      .notNull()
      .references(() => positions.id),
    // Exact moments, so a shift can go past midnight. It belongs to the day it starts
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }).notNull(),
    status: shiftStatusEnum().notNull().default('draft'),
    notes: text().notNull().default(''),
    createdBy: uuid()
      .notNull()
      .references(() => users.id),
    publishedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('shifts_starts_at_idx').on(table.startsAt),
    index('shifts_user_id_idx').on(table.userId, table.startsAt),
    check('shifts_times_check', sql`${table.endsAt} > ${table.startsAt}`),
  ],
)
