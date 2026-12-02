import { and, asc, eq } from 'drizzle-orm'
import { passwordTokens, users, type InviteUser, type UpdateMe, type UpdateUser, type User } from '@bardash/shared'
import { db, type DbUser } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'

// Only these fields go to the browser
export function toUserResponse(user: DbUser): User {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    lastProvider: user.lastProvider,
    language: user.language,
    // Never the hash itself: the browser only needs to know whether there is one
    hasPassword: user.passwordHash !== null,
    createdAt: user.createdAt.toISOString(),
  }
}

export function listUsers() {
  return db
    .select()
    .from(users)
    .where(notDeleted(users))
    .orderBy(asc(users.name))
}

// Invite = add to the users table. A user that was deleted before is restored.
export async function inviteUser(input: InviteUser) {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email))

  if (existing && !existing.deletedAt) throw new AppError('EMAIL_IN_USE', 'A user with this email already exists')

  if (existing) {
    const [restored] = await db
      .update(users)
      .set({ ...input, deletedAt: null })
      .where(eq(users.id, existing.id))
      .returning()

    return restored!
  }

  const [created] = await db
    .insert(users)
    .values(input)
    .returning()

  return created!
}

export async function updateUser(id: string, input: UpdateUser, currentUser: DbUser) {
  const user = await getActiveUser(id)

  if (id === currentUser.id && input.role === 'user') {
    throw new AppError('FORBIDDEN', 'You cannot remove your own admin role')
  }

  if (input.email && input.email !== user.email) await checkEmailIsFree(input.email)

  // Drizzle refuses an update without fields. Nothing sent means nothing to change
  if (Object.values(input).every((value) => value === undefined)) return user

  const [updated] = await db
    .update(users)
    .set(input)
    .where(eq(users.id, id))
    .returning()

  return updated!
}

// What someone changes about themselves in Settings
export async function updateMe(id: string, input: UpdateMe) {
  const [updated] = await db
    .update(users)
    .set(input)
    .where(eq(users.id, id))
    .returning()

  return updated!
}

async function checkEmailIsFree(email: string) {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))

  if (!existing) return

  // Someone who was removed is not in the list any more, but still has their email
  if (existing.deletedAt) throw new AppError('EMAIL_OF_REMOVED_USER', 'This email belongs to a removed user')

  throw new AppError('EMAIL_IN_USE', 'A user with this email already exists')
}

export async function deleteUser(id: string, currentUser: DbUser) {
  if (id === currentUser.id) throw new AppError('FORBIDDEN', 'You cannot delete yourself')

  await getActiveUser(id)
  // Removing access also removes the password and any open password link
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ deletedAt: new Date(), passwordHash: null })
      .where(eq(users.id, id))
    await tx
      .delete(passwordTokens)
      .where(eq(passwordTokens.userId, id))
  })
}

export async function getActiveUser(id: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, id), notDeleted(users)))

  if (!user) throw new AppError('NOT_FOUND', 'User not found')

  return user
}
