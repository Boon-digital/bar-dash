import { index, json, pgEnum, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'
import { createdAt, deletedAt, id, pgTable, updatedAt } from './columns.ts'

export const userRoleEnum = pgEnum('user_role', ['admin', 'user'])
export const authProviderEnum = pgEnum('auth_provider', ['google', 'microsoft', 'password'])

// Only invited users can log in: we recognise someone by email, not by provider
export const users = pgTable('users', {
  id: id(),
  email: text().notNull().unique(),
  name: text().notNull(),
  role: userRoleEnum().notNull().default('user'),
  lastProvider: authProviderEnum(),
  // Optional: only for people who log in with a password instead of Google or Microsoft
  passwordHash: text(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
})

// One-time links to choose a password. Like passwords, we only store a hash of the token
export const passwordTokens = pgTable(
  'password_tokens',
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    tokenHash: text().notNull().unique(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [index('password_tokens_user_id_idx').on(table.userId)],
)

// Login sessions, written by connect-pg-simple (express-session). The columns are fixed by that package
export const session = pgTable(
  'session',
  {
    sid: varchar().primaryKey(),
    sess: json().notNull(),
    expire: timestamp({ precision: 6 }).notNull(),
  },
  (table) => [index('IDX_session_expire').on(table.expire)],
)
