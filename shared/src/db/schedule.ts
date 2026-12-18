import { sql } from 'drizzle-orm'
import { check, date, index, smallint, text, time, uuid } from 'drizzle-orm/pg-core'
import { createdAt, deletedAt, id, pgTable, updatedAt } from './columns.ts'
import { users } from './users.ts'

// For the bar and the staff: userId null = the bar.
// Staff reasons are private, so a bar query must ask for userId null

// The normal week. No row for a day = closed. Two rows for a day = a break in between
export const scheduleHours = pgTable(
  'schedule_hours',
  {
    id: id(),
    userId: uuid().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    // 0 = Monday. Friday 16:00-02:00 belongs to Friday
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

// Replaces the whole day of the normal week
export const scheduleExceptions = pgTable(
  'schedule_exceptions',
  {
    id: id(),
    userId: uuid().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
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
    check('schedule_exceptions_times_check', sql`(${table.startTime} is null) = (${table.endTime} is null)`),
  ],
)
