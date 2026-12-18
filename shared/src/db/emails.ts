import { date, index, text, uuid } from 'drizzle-orm/pg-core'
import { createdAt, id, pgTable } from './columns.ts'
import { users } from './users.ts'

// Log of every email, also failed ones. Rows are never changed or deleted
export const emailLogs = pgTable(
  'email_logs',
  {
    id: id(),
    // The address too: someone can change it later
    userId: uuid()
      .notNull()
      .references(() => users.id),
    toAddress: text().notNull(),
    weekStart: date().notNull(),
    subject: text().notNull(),
    body: text().notNull(),
    sentBy: uuid()
      .notNull()
      .references(() => users.id),
    resendId: text(),
    error: text(),
    createdAt: createdAt(),
  },
  (table) => [index('email_logs_user_id_idx').on(table.userId, table.createdAt)],
)
