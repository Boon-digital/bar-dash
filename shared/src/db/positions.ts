import { sql } from 'drizzle-orm'
import { pgEnum, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { createdAt, deletedAt, id, pgTable, updatedAt } from './columns.ts'

// The name, not the color: every theme has its own version
export const positionColorEnum = pgEnum('position_color', ['blue', 'green', 'violet', 'pink', 'teal', 'orange', 'dark'])

export const positions = pgTable(
  'positions',
  {
    id: id(),
    name: text().notNull(),
    color: positionColorEnum().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  // "bar" and "Bar" are the same. Removed ones count too
  (table) => [uniqueIndex('positions_name_idx').on(sql`lower(${table.name})`)],
)
