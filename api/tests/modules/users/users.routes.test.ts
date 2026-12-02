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

  it('does not let you remove your own admin role', async () => {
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
