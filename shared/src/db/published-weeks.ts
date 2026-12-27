import { date, timestamp, uuid } from 'drizzle-orm/pg-core'
import { pgTable } from './columns.ts'
import { users } from './users.ts'

// A row = staff can see every shift of that week, also the ones added later. Rows are never deleted.
// The only place that knows this: a shift is a draft or published because of its week
export const publishedWeeks = pgTable('published_weeks', {
  // The Monday
  weekStart: date().primaryKey(),
  publishedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  // null = published before we kept this
  publishedBy: uuid().references(() => users.id),
})
