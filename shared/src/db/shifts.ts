import { sql } from 'drizzle-orm'
import { check, index, pgEnum, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { createdAt, id, pgTable, updatedAt } from './columns.ts'
import { positions } from './positions.ts'
import { users } from './users.ts'

// draft = only managers see it, published = the staff see it too, cancelled = it was published and then deleted
export const shiftStatusEnum = pgEnum('shift_status', ['draft', 'published', 'cancelled'])

// Someone who is there: a shift always has a person and a position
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
    // Exact moments, so a shift can go past midnight. It belongs to the day it starts: Friday 18:00-02:00 is a Friday shift
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }).notNull(),
    status: shiftStatusEnum().notNull().default('draft'),
    // For the staff, e.g. "You open the bar". Can be empty
    notes: text().notNull().default(''),
    createdBy: uuid()
      .notNull()
      .references(() => users.id),
    // The first moment the staff could see it. Empty while it is a draft
    publishedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    // For one week of the roster, and for the shifts of one person
    index('shifts_starts_at_idx').on(table.startsAt),
    index('shifts_user_id_idx').on(table.userId, table.startsAt),
    check('shifts_times_check', sql`${table.endsAt} > ${table.startsAt}`),
  ],
)
