import { eq } from 'drizzle-orm'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { users } from '@bardash/shared'
import { createUser, first, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'

const app = createApp()

let admin: Awaited<ReturnType<typeof createUser>>
let adminCookie: string

beforeEach(async () => {
  await resetDatabase()
  admin = await createUser({ email: 'admin@bardash.test', name: 'Admin', role: 'admin' })
  adminCookie = await loginCookie(admin)
})

describe('/api/users', () => {
  it('is not allowed for a normal user', async () => {
    const user = await createUser({ role: 'user' })

    const res = await request(app)
      .get('/api/users')
      .set('Cookie', await loginCookie(user))

    expect(res.status).toBe(403)
  })

  it('lists the users that are not deleted', async () => {
    const deleted = await createUser({ name: 'Gone' })
    await db
      .update(users)
      .set({ deletedAt: new Date() })
      .where(eq(users.id, deleted.id))

    const res = await request(app).get('/api/users').set('Cookie', adminCookie)

    expect(res.status).toBe(200)
    expect(res.body.data.map((u: { name: string }) => u.name)).toEqual(['Admin'])
  })

  it('invites a user with a lowercase email', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Cookie', adminCookie)
      .send({ email: 'New@BarDash.test', name: 'New colleague', role: 'user' })

    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      email: 'new@bardash.test',
      name: 'New colleague',
      role: 'user',
      lastProvider: null,
    })
  })

  it('returns 400 for an invalid email', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Cookie', adminCookie)
      .send({ email: 'nope', name: 'X', role: 'user' })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('returns 409 when the email is already in use', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Cookie', adminCookie)
      .send({ email: 'admin@bardash.test', name: 'Again', role: 'user' })

    expect(res.status).toBe(409)
  })

  it('restores a deleted user when you invite them again', async () => {
    const old = await createUser({ email: 'back@bardash.test' })
    await db
      .update(users)
      .set({ deletedAt: new Date() })
      .where(eq(users.id, old.id))

    const res = await request(app)
      .post('/api/users')
      .set('Cookie', adminCookie)
      .send({ email: 'back@bardash.test', name: 'Back again', role: 'user' })

    expect(res.status).toBe(201)
    expect(res.body.id).toBe(old.id)
  })

  it('changes the role of a user', async () => {
    const user = await createUser({ role: 'user' })

    const res = await request(app).patch(`/api/users/${user.id}`).set('Cookie', adminCookie).send({ role: 'admin' })

    expect(res.status).toBe(200)
    expect(res.body.role).toBe('admin')
  })

  it('changes the name and email, with a lowercase email', async () => {
    const user = await createUser()

    const res = await request(app)
      .patch(`/api/users/${user.id}`)
      .set('Cookie', adminCookie)
      .send({ name: 'Lisa Bakker', email: 'Lisa@BarDash.test' })

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ name: 'Lisa Bakker', email: 'lisa@bardash.test', role: 'user' })
  })

  it('lets you save a user without changing the email', async () => {
    const user = await createUser({ email: 'lisa@bardash.test' })

    const res = await request(app)
      .patch(`/api/users/${user.id}`)
      .set('Cookie', adminCookie)
      .send({ name: 'Lisa Bakker', email: 'lisa@bardash.test' })

    expect(res.status).toBe(200)
  })

  it('returns 409 when you change the email to one that is already in use', async () => {
    const user = await createUser()
    const removed = await createUser({ email: 'removed@bardash.test' })
    await db
      .update(users)
      .set({ deletedAt: new Date() })
      .where(eq(users.id, removed.id))

    const patch = (email: string) =>
      request(app).patch(`/api/users/${user.id}`).set('Cookie', adminCookie).send({ email })
    const inUse = await patch('admin@bardash.test')
    const inUseByRemoved = await patch('removed@bardash.test')

    expect(inUse.status).toBe(409)
    expect(inUse.body.error.message).toContain('already exists')
    expect(inUseByRemoved.status).toBe(409)
    expect(inUseByRemoved.body.error.message).toContain('removed user')
  })

  it('does not let you change your own role', async () => {
    const res = await request(app).patch(`/api/users/${admin.id}`).set('Cookie', adminCookie).send({ role: 'user' })

    expect(res.status).toBe(403)
  })

  it('soft deletes a user', async () => {
    const user = await createUser()

    const res = await request(app).delete(`/api/users/${user.id}`).set('Cookie', adminCookie)

    expect(res.status).toBe(204)

    const after = await first(
      db
        .select()
        .from(users)
        .where(eq(users.id, user.id)),
    )
    expect(after.deletedAt).not.toBeNull()
  })

  it('does not let you delete yourself', async () => {
    const res = await request(app).delete(`/api/users/${admin.id}`).set('Cookie', adminCookie)

    expect(res.status).toBe(403)
  })

  it('returns 404 for a user that does not exist', async () => {
    const res = await request(app).delete('/api/users/0195f3a2-0000-7000-8000-000000000000').set('Cookie', adminCookie)

    expect(res.status).toBe(404)
  })
})

describe('developers in /api/users', () => {
  let developer: Awaited<ReturnType<typeof createUser>>
  let developerCookie: string

  beforeEach(async () => {
    developer = await createUser({ email: 'dev@bardash.test', name: 'Developer', role: 'developer' })
    developerCookie = await loginCookie(developer)
  })

  it('only lists developers for a developer', async () => {
    const names = async (cookie: string) => {
      const res = await request(app).get('/api/users').set('Cookie', cookie)

      return res.body.data.map((user: { name: string }) => user.name)
    }

    expect(await names(adminCookie)).toEqual(['Admin'])
    expect(await names(developerCookie)).toEqual(['Admin', 'Developer'])
  })

  it('acts as if a developer does not exist when an admin tries to change one', async () => {
    const url = `/api/users/${developer.id}`
    const patch = await request(app).patch(url).set('Cookie', adminCookie).send({ email: 'mine@bardash.test' })
    const remove = await request(app).delete(url).set('Cookie', adminCookie)
    // With this link the admin could choose a password, and log in as the developer
    const passwordLink = await request(app).post(`${url}/password-link`).set('Cookie', adminCookie)

    expect([patch.status, remove.status, passwordLink.status]).toEqual([404, 404, 404])

    const after = await first(
      db
        .select()
        .from(users)
        .where(eq(users.id, developer.id)),
    )
    expect(after).toMatchObject({ email: 'dev@bardash.test', role: 'developer', deletedAt: null })
  })

  it('does not let an admin make anyone a developer, also not themselves', async () => {
    const user = await createUser()
    const makeDeveloper = (id: string) =>
      request(app).patch(`/api/users/${id}`).set('Cookie', adminCookie).send({ role: 'developer' })
    const invite = await request(app)
      .post('/api/users')
      .set('Cookie', adminCookie)
      .send({ email: 'new@bardash.test', name: 'New', role: 'developer' })

    expect((await makeDeveloper(user.id)).status).toBe(403)
    expect((await makeDeveloper(admin.id)).status).toBe(403)
    expect(invite.status).toBe(403)
  })

  it('lets a developer invite, change and remove another developer', async () => {
    const invite = await request(app)
      .post('/api/users')
      .set('Cookie', developerCookie)
      .send({ email: 'new@bardash.test', name: 'New', role: 'developer' })
    const url = `/api/users/${invite.body.id}`
    const patch = await request(app).patch(url).set('Cookie', developerCookie).send({ name: 'Newer' })
    const passwordLink = await request(app).post(`${url}/password-link`).set('Cookie', developerCookie)
    const remove = await request(app).delete(url).set('Cookie', developerCookie)

    expect([invite.status, patch.status, passwordLink.status, remove.status]).toEqual([201, 200, 201, 204])
  })

  it('does not let a developer change their own role', async () => {
    const res = await request(app)
      .patch(`/api/users/${developer.id}`)
      .set('Cookie', developerCookie)
      .send({ role: 'admin' })

    expect(res.status).toBe(403)
  })
})
