import { isNull } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'

// Soft delete: "deleting" fills in deleted_at, the row itself stays.
// Add this to every list and detail query, so deleted records are hidden:
//   db.select().from(users).where(and(notDeleted(users), ...))
// Don't add it to a join: the name of a deleted user must still show on something they made earlier.
export function notDeleted(table: { deletedAt: PgColumn }) {
  return isNull(table.deletedAt)
}
