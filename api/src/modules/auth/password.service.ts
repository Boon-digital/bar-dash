import { createHash, randomBytes } from 'node:crypto'
import { hash, verify } from '@node-rs/argon2'
import { and, eq, getColumns, sql } from 'drizzle-orm'
import { passwordTokens, session, users } from '@bardash/shared'
import { db } from '../../db/index.ts'
import { env } from '../../lib/env.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'

const LINK_VALID_FOR = 3 * 24 * 60 * 60 * 1000 // 3 days

// argon2id with the default settings, which are what OWASP recommends.
// It is slow on purpose: guessing millions of passwords from a stolen hash then takes years
export function hashPassword(password: string) {
  return hash(password)
}

// For an email that does not exist we still check a password, so that answer takes just as long.
// Otherwise you could find out which emails have an account by timing the response
let dummyHash: Promise<string> | undefined

export async function loginWithPassword(email: string, password: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), notDeleted(users)))
  dummyHash ??= hashPassword('not-a-real-password')
  const valid = await verify(user?.passwordHash ?? (await dummyHash), password)

  // The same message for every case: unknown email, no password set, or wrong password
  if (!user?.passwordHash || !valid) throw new AppError('LOGIN_INCORRECT', 'Email or password is incorrect')

  const [loggedIn] = await db
    .update(users)
    .set({ lastProvider: 'password' })
    .where(eq(users.id, user.id))
    .returning()

  return loggedIn!
}

// The token is long and random, so a fast hash (SHA-256) is enough here, unlike for passwords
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

  // The token goes after the #. Browsers never send that part to a server, so it stays out of every log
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
    // Deleting the link first means it works only once, even when it is used twice at the same moment
    const deleted = await tx
      .delete(passwordTokens)
      .where(eq(passwordTokens.tokenHash, hashToken(token)))
      .returning({ id: passwordTokens.id })

    if (deleted.length === 0) throw linkExpired()

    // A new password logs out everyone who was logged in as this user (in case someone else was)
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
