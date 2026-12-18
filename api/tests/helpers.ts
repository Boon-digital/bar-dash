import { randomUUID } from 'node:crypto'
import { sign } from 'cookie-signature'
import { sql } from 'drizzle-orm'
import { session, users, type UserRole } from '@bardash/shared'
import { db } from '../src/db/index.ts'
import { env } from '../src/lib/env.ts'
import { SESSION_COOKIE } from '../src/lib/session.ts'

export async function resetDatabase() {
  await db.execute(sql`TRUNCATE TABLE users, session CASCADE`)
}

export async function first<T>(query: PromiseLike<T[]>): Promise<T> {
  const [row] = await query

  if (!row) throw new Error('The query found no rows')

  return row
}

export function createUser(data: { email?: string; name?: string; role?: UserRole; passwordHash?: string } = {}) {
  return first(
    db
      .insert(users)
      .values({ email: `user-${randomUUID()}@test.local`, name: 'Test User', role: 'user', ...data })
      .returning(),
  )
}

// Fake login: writes a session and returns its cookie
export async function loginCookie(user: { id: string }) {
  const sid = randomUUID()
  const expire = new Date(Date.now() + 60 * 60 * 1000)
  await db
    .insert(session)
    .values({
      sid,
      expire,
      sess: { cookie: { originalMaxAge: 60 * 60 * 1000, expires: expire.toISOString(), path: '/' }, userId: user.id },
    })

  // express-session signs the session id with SESSION_SECRET: "s:" + id + "." + signature
  return `${SESSION_COOKIE}=${encodeURIComponent(`s:${sign(sid, env.SESSION_SECRET)}`)}`
}
