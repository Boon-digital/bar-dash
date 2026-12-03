import { sql } from 'drizzle-orm'
import { pgEnum, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { createdAt, deletedAt, id, pgTable, updatedAt } from './columns.ts'

// The word, not the color itself: every theme, light and dark, shows a version of it that you can read
// (web/src/features/positions/colors.ts)
export const positionColorEnum = pgEnum('position_color', ['blue', 'green', 'violet', 'pink', 'teal', 'orange', 'dark'])

// What someone does during a shift, e.g. Bar, Floor or Kitchen. It belongs to the shift, not to the person
export const positions = pgTable(
  'positions',
  {
    id: id(),
    name: text().notNull(),
    color: positionColorEnum().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    // Removed: you can't pick it for new shifts any more, but the shifts that have it keep it
    deletedAt: deletedAt(),
  },
  // "bar" and "Bar" are the same name. Removed positions count too: add one again, and the old one comes back
  (table) => [uniqueIndex('positions_name_idx').on(sql`lower(${table.name})`)],
)
