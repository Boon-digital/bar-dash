import { and, eq } from 'drizzle-orm'
import { users, type AuthProvider } from '@bardash/shared'
import { db } from '../../db/index.ts'
import { notDeleted } from '../../lib/soft-delete.ts'

// Only invited users get in, matched by email. No row back = not invited
export async function findInvitedUser(email: string | undefined, provider: AuthProvider) {
  if (!email) return null

  const [user] = await db
    .update(users)
    .set({ lastProvider: provider })
    .where(and(eq(users.email, email.trim().toLowerCase()), notDeleted(users)))
    .returning()

  return user ?? null
}
