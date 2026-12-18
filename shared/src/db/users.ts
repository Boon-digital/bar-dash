import { index, json, pgEnum, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'
import { createdAt, deletedAt, id, pgTable, updatedAt } from './columns.ts'

export const userRoleEnum = pgEnum('user_role', ['developer', 'admin', 'user'])
export const authProviderEnum = pgEnum('auth_provider', ['google', 'microsoft', 'password'])
export const languageEnum = pgEnum('language', ['en', 'nl'])

export const users = pgTable('users', {
  id: id(),
  email: text().notNull().unique(),
  name: text().notNull(),
  role: userRoleEnum().notNull().default('user'),
  lastProvider: authProviderEnum(),
  // Empty = follow the browser language
  language: languageEnum(),
  passwordHash: text(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: deletedAt(),
})

// Only a hash of the token, like passwords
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

// Written by connect-pg-simple, which fixes the columns
export const session = pgTable(
  'session',
  {
    sid: varchar().primaryKey(),
    sess: json().notNull(),
    expire: timestamp({ precision: 6 }).notNull(),
  },
  (table) => [index('IDX_session_expire').on(table.expire)],
)
