import { text } from 'drizzle-orm/pg-core'
import { createdAt, id, pgTable, updatedAt } from './columns.ts'

// The bar itself. This table always has exactly one row, made by the migration: one installation is one bar.
// That is why no other table has a companyId, and why you can only read and change it, not add or remove one
export const company = pgTable('company', {
  id: id(),
  // What staff and guests see, e.g. "De Gouden Bal"
  name: text().notNull(),
  // The name on paper, e.g. "De Gouden Bal B.V."
  legalName: text().notNull().default(''),
  address: text().notNull().default(''),
  // e.g. "Europe/Amsterdam". Without it, "open at 16:00" has no fixed meaning
  timezone: text().notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})
