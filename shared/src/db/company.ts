import { text } from 'drizzle-orm/pg-core'
import { createdAt, id, pgTable, updatedAt } from './columns.ts'

// Always exactly one row, made by the migration: one installation is one bar
export const company = pgTable('company', {
  id: id(),
  name: text().notNull(),
  legalName: text().notNull().default(''),
  address: text().notNull().default(''),
  timezone: text().notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})
