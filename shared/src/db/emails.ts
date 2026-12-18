import { date, index, text, uuid } from 'drizzle-orm/pg-core'
import { createdAt, id, pgTable } from './columns.ts'
import { users } from './users.ts'

// Every email the app sends, also when sending failed. So you can see later when someone was told (decision 182).
// Rows are never changed or deleted: it is a log
export const emailLogs = pgTable(
  'email_logs',
  {
    id: id(),
    // Who got it. The address is kept as well, because someone can change it later
    userId: uuid()
      .notNull()
      .references(() => users.id),
    toAddress: text().notNull(),
    // The Monday of the week in the email
    weekStart: date().notNull(),
    subject: text().notNull(),
    // The text as it went out
    body: text().notNull(),
    // Who clicked Save or Publish
    sentBy: uuid()
      .notNull()
      .references(() => users.id),
    // The id Resend gives the email. Empty when sending failed: then `error` says why
    resendId: text(),
    error: text(),
    createdAt: createdAt(),
  },
  (table) => [index('email_logs_user_id_idx').on(table.userId, table.createdAt)],
)
