import { sql } from 'drizzle-orm'
import { check, date, index, smallint, text, time, uuid } from 'drizzle-orm/pg-core'
import { createdAt, deletedAt, id, pgTable, updatedAt } from './columns.ts'
import { users } from './users.ts'

// Both tables are for the bar and for the staff: the rules are the same, so we write them once.
// - userId empty = the opening hours of the bar
// - userId filled = when this person can work
// Reasons of staff are private, so a query for the bar must always ask for an empty userId

// The normal week. No row for a day = closed. Two rows for a day = a break in between
export const scheduleHours = pgTable(
  'schedule_hours',
  {
    id: id(),
    userId: uuid().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    // 0 = Monday ... 6 = Sunday. It is the day you open: Friday 16:00-02:00 belongs to Friday
    dayOfWeek: smallint().notNull(),
    startTime: time().notNull(),
    // Earlier than startTime = the next day
    endTime: time().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('schedule_hours_user_id_idx').on(table.userId),
    check('schedule_hours_day_of_week_check', sql`${table.dayOfWeek} between 0 and 6`),
  ],
)

// Other hours on certain dates, e.g. Christmas. An exception replaces the whole day, so the normal week does not count
export const scheduleExceptions = pgTable(
  'schedule_exceptions',
  {
    id: id(),
    userId: uuid().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    // Dates without a time, e.g. "2026-12-24". For one day they are the same
    startDate: date().notNull(),
    endDate: date().notNull(),
    // Both empty = closed all day
    startTime: time(),
    endTime: time(),
    reason: text().notNull().default(''),
    createdBy: uuid()
      .notNull()
      .references(() => users.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (table) => [
    index('schedule_exceptions_user_id_idx').on(table.userId, table.endDate),
    check('schedule_exceptions_dates_check', sql`${table.endDate} >= ${table.startDate}`),
    // Only one of the two filled would mean nothing
    check('schedule_exceptions_times_check', sql`(${table.startTime} is null) = (${table.endTime} is null)`),
  ],
)
