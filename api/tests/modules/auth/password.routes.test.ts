import { eq } from 'drizzle-orm'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { passwordTokens, users } from '@bardash/shared'
import { createUser, first, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'
import { createPasswordLink, hashPassword } from '../../../src/modules/auth/password.service.ts'

const app = createApp()

beforeEach(resetDatabase)

// The token is the part after the # in the link
async function newLinkToken(userId: string) {
  const { url } = await createPasswordLink(userId)

  return new URL(url).hash.slice(1)
}

describe('POST /api/auth/password/login', () => {
  it('logs you in with the right password', async () => {
    await createUser({ email: 'anna@bardash.test', passwordHash: await hashPassword('correct horse battery') })

    const login = await request(app)
      .post('/api/auth/password/login')
      .send({ email: ' Anna@BarDash.test ', password: 'correct horse battery' })
    const me = await request(app).get('/api/auth/me').set('Cookie', login.headers['set-cookie']!)

    expect(login.status).toBe(200)
    expect(login.body).toMatchObject({ email: 'anna@bardash.test', lastProvider: 'password', hasPassword: true })
    expect(login.body).not.toHaveProperty('passwordHash')
    expect(me.status).toBe(200)
  })

  it('gives the same answer for a wrong password, an unknown email and a user without password', async () => {
    await createUser({ email: 'anna@bardash.test', passwordHash: await hashPassword('correct horse battery') })
    await createUser({ email: 'google-only@bardash.test' })

    const attempts = [
      { email: 'anna@bardash.test', password: 'wrong password' },
      { email: 'nobody@bardash.test', password: 'correct horse battery' },
      { email: 'google-only@bardash.test', password: 'anything at all' },
    ]
    for (const attempt of attempts) {
      const res = await request(app).post('/api/auth/password/login').send(attempt)

      expect(res.status).toBe(401)
      expect(res.body.error.message).toBe('Email or password is incorrect')
    }
  })
})

describe('password links', () => {
  it('lets an admin create a link, only for themselves to send on', async () => {
    const admin = await createUser({ role: 'admin' })
    const anna = await createUser({ email: 'anna@bardash.test' })

    const res = await request(app)
      .post(`/api/users/${anna.id}/password-link`)
      .set('Cookie', await loginCookie(admin))
    const asNormalUser = await request(app)
      .post(`/api/users/${anna.id}/password-link`)
      .set('Cookie', await loginCookie(anna))

    expect(res.status).toBe(201)
    expect(res.body.url).toMatch(/^http:\/\/localhost:5180\/set-password#[\w-]{43}$/)
    expect(asNormalUser.status).toBe(403)
  })

  it('shows who the link is for', async () => {
    const anna = await createUser({ email: 'anna@bardash.test', name: 'Anna' })

    const res = await request(app)
      .post('/api/auth/password/check-link')
      .send({ token: await newLinkToken(anna.id) })

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ email: 'anna@bardash.test', name: 'Anna' })
  })

  it('sets the password, logs you in, and works only once', async () => {
    const anna = await createUser({ email: 'anna@bardash.test' })
    const token = await newLinkToken(anna.id)

    const set = await request(app).post('/api/auth/password/set').send({ token, password: 'my new password' })
    const again = await request(app).post('/api/auth/password/set').send({ token, password: 'another password' })
    const login = await request(app)
      .post('/api/auth/password/login')
      .send({ email: 'anna@bardash.test', password: 'my new password' })

    expect(set.status).toBe(200)
    expect(set.headers['set-cookie']).toBeDefined()
    expect(again.status).toBe(404)
    expect(login.status).toBe(200)
  })

  it('logs out the other sessions of that user', async () => {
    const anna = await createUser()
    const oldCookie = await loginCookie(anna)

    await request(app)
      .post('/api/auth/password/set')
      .send({ token: await newLinkToken(anna.id), password: 'my new password' })
    const me = await request(app).get('/api/auth/me').set('Cookie', oldCookie)

    expect(me.status).toBe(401)
  })

  it('only the newest link works', async () => {
    const anna = await createUser()
    const oldToken = await newLinkToken(anna.id)
    await newLinkToken(anna.id)

    const res = await request(app).post('/api/auth/password/check-link').send({ token: oldToken })

    expect(res.status).toBe(404)
  })

  it('refuses an expired link', async () => {
    const anna = await createUser()
    const token = await newLinkToken(anna.id)
    await db
      .update(passwordTokens)
      .set({ expiresAt: new Date(Date.now() - 1000) })

    const res = await request(app).post('/api/auth/password/set').send({ token, password: 'my new password' })

    expect(res.status).toBe(404)
    expect(res.body.error.message).toBe('This link has expired or was already used')
  })

  it('refuses a password that is too short', async () => {
    const anna = await createUser()

    const res = await request(app)
      .post('/api/auth/password/set')
      .send({ token: await newLinkToken(anna.id), password: 'short' })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('removing a user also removes their password and links', async () => {
    const admin = await createUser({ role: 'admin' })
    const anna = await createUser({ passwordHash: await hashPassword('correct horse battery') })
    await newLinkToken(anna.id)

    await request(app)
      .delete(`/api/users/${anna.id}`)
      .set('Cookie', await loginCookie(admin))

    const after = await first(
      db
        .select()
        .from(users)
        .where(eq(users.id, anna.id)),
    )
    expect(after.passwordHash).toBeNull()
    expect(await db.$count(passwordTokens)).toBe(0)
  })
})
