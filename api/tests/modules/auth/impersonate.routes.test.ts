import { eq } from 'drizzle-orm'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { users, type UserRole } from '@bardash/shared'
import { createUser, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'

const app = createApp()

let developer: Awaited<ReturnType<typeof createUser>>
let lisa: Awaited<ReturnType<typeof createUser>>
let cookie: string

beforeEach(async () => {
  await resetDatabase()
  developer = await createUser({ name: 'Ruben', role: 'developer' })
  lisa = await createUser({ name: 'Lisa', role: 'user' })
  cookie = await loginCookie(developer)
})

const start = (userId: string) => request(app).post('/api/auth/impersonate').set('Cookie', cookie).send({ userId })
const stop = () => request(app).delete('/api/auth/impersonate').set('Cookie', cookie)
const me = async () => (await request(app).get('/api/auth/me').set('Cookie', cookie)).body
const listUsers = () => request(app).get('/api/users').set('Cookie', cookie)

function setRole(id: string, role: UserRole) {
  return db
    .update(users)
    .set({ role })
    .where(eq(users.id, id))
}

describe('/api/auth/impersonate', () => {
  it('gives you the identity and the rights of the other user, until you stop', async () => {
    expect(await me()).toMatchObject({ name: 'Ruben', impersonating: false })

    expect((await start(lisa.id)).status).toBe(204)
    expect(await me()).toMatchObject({ name: 'Lisa', role: 'user', impersonating: true })
    expect((await listUsers()).status).toBe(403)

    expect((await stop()).status).toBe(204)
    expect(await me()).toMatchObject({ name: 'Ruben', role: 'developer', impersonating: false })
    expect((await listUsers()).status).toBe(200)
  })

  it('is not allowed for a normal user or an admin', async () => {
    const admin = await createUser({ name: 'Mark', role: 'admin' })
    const other = await createUser()

    for (const user of [lisa, admin]) {
      cookie = await loginCookie(user)

      expect((await start(other.id)).status).toBe(403)
      expect(await me()).toMatchObject({ name: user.name, impersonating: false })
    }
  })

  it('lets you log in as an admin, who does not see you', async () => {
    const admin = await createUser({ name: 'Mark', role: 'admin' })

    expect((await start(admin.id)).status).toBe(204)
    expect(await me()).toMatchObject({ name: 'Mark', role: 'admin', impersonating: true })
    expect((await listUsers()).body.data.map((user: { name: string }) => user.name)).toEqual(['Lisa', 'Mark'])
  })

  it('is not allowed without logging in', async () => {
    const res = await request(app).post('/api/auth/impersonate').send({ userId: lisa.id })

    expect(res.status).toBe(401)
  })

  it('does not let you log in as another developer', async () => {
    const otherDeveloper = await createUser({ role: 'developer' })

    expect((await start(otherDeveloper.id)).status).toBe(403)
    expect(await me()).toMatchObject({ name: 'Ruben', impersonating: false })
  })

  it('does not let you go from one user on to the next', async () => {
    const other = await createUser()
    await start(lisa.id)

    expect((await start(other.id)).status).toBe(403)
    expect(await me()).toMatchObject({ name: 'Lisa' })
  })

  it('makes you yourself again when the other user is removed', async () => {
    await start(lisa.id)
    await db
      .update(users)
      .set({ deletedAt: new Date() })
      .where(eq(users.id, lisa.id))

    expect(await me()).toMatchObject({ name: 'Ruben', impersonating: false })
  })

  it('stops for good when the other user becomes a developer', async () => {
    await start(lisa.id)
    await setRole(lisa.id, 'developer')
    expect(await me()).toMatchObject({ name: 'Ruben', impersonating: false })

    await setRole(lisa.id, 'user')
    expect(await me()).toMatchObject({ name: 'Ruben', impersonating: false })
  })

  it('stops when you are no longer a developer yourself', async () => {
    await start(lisa.id)
    await setRole(developer.id, 'admin')

    expect(await me()).toMatchObject({ name: 'Ruben', role: 'admin', impersonating: false })
  })

  it('logs you out completely when you log out', async () => {
    await start(lisa.id)
    await request(app).post('/api/auth/logout').set('Cookie', cookie)

    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).status).toBe(401)
  })
})
