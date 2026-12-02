import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createUser, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'

const app = createApp()

beforeEach(resetDatabase)

describe('GET /api/auth/me', () => {
  it('returns the logged-in user', async () => {
    const user = await createUser({ email: 'ruben@bardash.test', name: 'Ruben', role: 'admin' })

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', await loginCookie(user))

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ id: user.id, email: 'ruben@bardash.test', name: 'Ruben', role: 'admin' })
  })

  it('returns 401 when you are not logged in', async () => {
    const res = await request(app).get('/api/auth/me')

    expect(res.status).toBe(401)
  })
})

describe('PATCH /api/auth/me', () => {
  it('saves your language', async () => {
    const cookie = await loginCookie(await createUser())
    const me = async () => (await request(app).get('/api/auth/me').set('Cookie', cookie)).body

    expect((await me()).language).toBeNull()

    const res = await request(app).patch('/api/auth/me').set('Cookie', cookie).send({ language: 'nl' })

    expect(res.status).toBe(200)
    expect((await me()).language).toBe('nl')
  })

  it('only changes your language, not your role', async () => {
    const cookie = await loginCookie(await createUser({ role: 'user' }))

    const res = await request(app).patch('/api/auth/me').set('Cookie', cookie).send({ language: 'nl', role: 'admin' })

    expect(res.body).toMatchObject({ language: 'nl', role: 'user' })
  })

  it('returns 400 for a language we do not have', async () => {
    const cookie = await loginCookie(await createUser())

    const res = await request(app).patch('/api/auth/me').set('Cookie', cookie).send({ language: 'fr' })

    expect(res.status).toBe(400)
  })

  it('returns 401 when you are not logged in', async () => {
    const res = await request(app).patch('/api/auth/me').send({ language: 'nl' })

    expect(res.status).toBe(401)
  })
})

describe('POST /api/auth/logout', () => {
  it('ends the session, so the same cookie no longer works', async () => {
    const cookie = await loginCookie(await createUser())

    const logout = await request(app).post('/api/auth/logout').set('Cookie', cookie)
    const me = await request(app).get('/api/auth/me').set('Cookie', cookie)

    expect(logout.status).toBe(204)
    expect(me.status).toBe(401)
  })
})

describe('GET /api/auth/google', () => {
  it('sends the browser to Google with our callback URL', async () => {
    const res = await request(app).get('/api/auth/google')

    expect(res.status).toBe(302)
    expect(res.headers.location).toContain('accounts.google.com')
    expect(res.headers.location).toContain(encodeURIComponent('http://localhost:5180/api/auth/google/callback'))
  })
})
