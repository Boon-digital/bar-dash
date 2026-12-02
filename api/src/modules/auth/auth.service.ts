import { and, eq } from 'drizzle-orm'
import { users, type AuthProvider } from '@bardash/shared'
import { db } from '../../db/index.ts'
import { notDeleted } from '../../lib/soft-delete.ts'

// Called after a successful Google or Microsoft login. Only invited users (in the users table) get in.
// We recognise someone by email, so the same person can use either provider.
// One update that also finds the user: no row back means not invited (or deleted)
export async function findInvitedUser(email: string | undefined, provider: AuthProvider) {
  if (!email) return null

  const [user] = await db
    .update(users)
    .set({ lastProvider: provider })
    .where(and(eq(users.email, email.trim().toLowerCase()), notDeleted(users)))
    .returning()

  return user ?? null
}
