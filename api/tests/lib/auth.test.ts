import { eq } from 'drizzle-orm'
import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { users } from '@bardash/shared'
import { createUser, loginCookie, resetDatabase } from '../helpers.ts'
import { db } from '../../src/db/index.ts'
import { loadUser, requireAuth, requirePermission } from '../../src/lib/auth.ts'
import { errorHandler } from '../../src/lib/errors.ts'
import { sessionMiddleware } from '../../src/lib/session.ts'

// A tiny app with one route per middleware
const app = express()
app.use(sessionMiddleware, loadUser)
app.get('/logged-in', requireAuth, (_req, res) => res.json({ ok: true }))
app.get('/users', requirePermission('users'), (_req, res) => res.json({ ok: true }))
app.use(errorHandler)

beforeEach(resetDatabase)

describe('requireAuth', () => {
  it('returns 401 without a session', async () => {
    const res = await request(app).get('/logged-in')

    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('UNAUTHORIZED')
  })

  it('lets a logged-in user through', async () => {
    const user = await createUser()

    const res = await request(app)
      .get('/logged-in')
      .set('Cookie', await loginCookie(user))

    expect(res.status).toBe(200)
  })

  it('returns 401 for a user that was deleted after logging in', async () => {
    const user = await createUser()
    const cookie = await loginCookie(user)
    await db
      .update(users)
      .set({ deletedAt: new Date() })
      .where(eq(users.id, user.id))

    const res = await request(app).get('/logged-in').set('Cookie', cookie)

    expect(res.status).toBe(401)
  })
})

describe('requirePermission', () => {
  it('returns 401 without a session', async () => {
    const res = await request(app).get('/users')

    expect(res.status).toBe(401)
  })

  it('returns 403 for a role without the right', async () => {
    const user = await createUser({ role: 'user' })

    const res = await request(app)
      .get('/users')
      .set('Cookie', await loginCookie(user))

    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('FORBIDDEN')
  })

  it('lets a role with the right through', async () => {
    const admin = await createUser({ role: 'admin' })

    const res = await request(app)
      .get('/users')
      .set('Cookie', await loginCookie(admin))

    expect(res.status).toBe(200)
  })
})
