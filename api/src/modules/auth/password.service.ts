import { createHash, randomBytes } from 'node:crypto'
import { hash, verify } from '@node-rs/argon2'
import { and, eq, getColumns, sql } from 'drizzle-orm'
import { passwordTokens, session, users } from '@bardash/shared'
import { db } from '../../db/index.ts'
import { env } from '../../lib/env.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'

const LINK_VALID_FOR = 3 * 24 * 60 * 60 * 1000

export function hashPassword(password: string) {
  return hash(password)
}

// Unknown email: still check a password, so the timing does not reveal which emails exist
let dummyHash: Promise<string> | undefined

export async function loginWithPassword(email: string, password: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), notDeleted(users)))
  dummyHash ??= hashPassword('not-a-real-password')
  const valid = await verify(user?.passwordHash ?? (await dummyHash), password)

  if (!user?.passwordHash || !valid) throw new AppError('LOGIN_INCORRECT', 'Email or password is incorrect')

  const [loggedIn] = await db
    .update(users)
    .set({ lastProvider: 'password' })
    .where(eq(users.id, user.id))
    .returning()

  return loggedIn!
}

// Long random token, so a fast hash is enough
function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function createPasswordLink(userId: string) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + LINK_VALID_FOR)

  // Only the newest link works
  await db.transaction(async (tx) => {
    await tx
      .delete(passwordTokens)
      .where(eq(passwordTokens.userId, userId))
    await tx
      .insert(passwordTokens)
      .values({ userId, tokenHash: hashToken(token), expiresAt })
  })

  // After the #: browsers never send it to a server, so it stays out of logs
  return { url: `${env.APP_URL}/set-password#${token}`, expiresAt }
}

const linkExpired = () => new AppError('LINK_EXPIRED', 'This link has expired or was already used')

export async function findLinkOwner(token: string) {
  const [link] = await db
    .select({ expiresAt: passwordTokens.expiresAt, user: getColumns(users) })
    .from(passwordTokens)
    .innerJoin(users, eq(passwordTokens.userId, users.id))
    .where(eq(passwordTokens.tokenHash, hashToken(token)))

  if (!link || link.expiresAt < new Date() || link.user.deletedAt) throw linkExpired()

  return link.user
}

export async function setPasswordWithLink(token: string, password: string) {
  const user = await findLinkOwner(token)
  const passwordHash = await hashPassword(password)

  return db.transaction(async (tx) => {
    // Delete first, so the link works only once, also when used twice at once
    const deleted = await tx
      .delete(passwordTokens)
      .where(eq(passwordTokens.tokenHash, hashToken(token)))
      .returning({ id: passwordTokens.id })

    if (deleted.length === 0) throw linkExpired()

    // Logs out every session of this user
    await tx
      .delete(session)
      .where(sql`${session.sess}->>'userId' = ${user.id}`)
    const [updated] = await tx
      .update(users)
      .set({ passwordHash, lastProvider: 'password' })
      .where(eq(users.id, user.id))
      .returning()

    return updated!
  })
}
