import { pgTableCreator, timestamp, uuid } from 'drizzle-orm/pg-core'
import { v7 as uuidv7 } from 'uuid'

// Use this instead of Drizzle's own pgTable: names in code are camelCase (firstName),
// in the database they become snake_case (first_name) automatically
export const pgTable = pgTableCreator((name) => name, 'snake_case')

// The columns that come back in every table. A UUID v7 starts with the time, so new rows sort last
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
