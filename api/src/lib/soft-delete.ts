import { isNull } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'

// Add to every list and detail query to hide deleted rows.
// Not to joins: old records still show deleted users
export function notDeleted(table: { deletedAt: PgColumn }) {
  return isNull(table.deletedAt)
}
