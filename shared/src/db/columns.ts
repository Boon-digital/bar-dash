import { pgTableCreator, timestamp, uuid } from 'drizzle-orm/pg-core'
import { v7 as uuidv7 } from 'uuid'

// Instead of Drizzle's pgTable: camelCase in code, snake_case in the database
export const pgTable = pgTableCreator((name) => name, 'snake_case')

// UUID v7 starts with the time, so new rows sort last
export const id = () =>
  uuid()
    .primaryKey()
    .$defaultFn(() => uuidv7())
export const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow()
export const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
export const deletedAt = () => timestamp({ withTimezone: true })
