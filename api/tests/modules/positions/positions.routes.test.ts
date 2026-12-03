import { eq } from 'drizzle-orm'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { positions, type Position } from '@bardash/shared'
import { createUser, first, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'

const app = createApp()

let adminCookie: string

beforeEach(async () => {
  await resetDatabase()
  await db.delete(positions)
  await db
    .insert(positions)
    .values([
      { name: 'Kitchen', color: 'violet' },
      { name: 'Bar', color: 'blue' },
    ])
  adminCookie = await loginCookie(await createUser({ role: 'admin' }))
})

async function list(cookie = adminCookie): Promise<Position[]> {
  return (await request(app).get('/api/positions').set('Cookie', cookie)).body.data
}

const add = (body: object) => request(app).post('/api/positions').set('Cookie', adminCookie).send(body)
const change = (id: string, body: object) =>
  request(app).put(`/api/positions/${id}`).set('Cookie', adminCookie).send(body)
const remove = (id: string) => request(app).delete(`/api/positions/${id}`).set('Cookie', adminCookie)

// The id of a position, also when it is removed
async function idOf(name: string) {
  const position = await first(
    db
      .select()
      .from(positions)
      .where(eq(positions.name, name)),
  )

  return position.id
}

describe('/api/positions', () => {
  it('lists them by name', async () => {
    expect((await list()).map(({ name, color }) => ({ name, color }))).toEqual([
      { name: 'Bar', color: 'blue' },
      { name: 'Kitchen', color: 'violet' },
    ])
  })

  it('lets a normal user read them, but not change them', async () => {
    const cookie = await loginCookie(await createUser({ role: 'user' }))
    const id = await idOf('Bar')
    const input = { name: 'Dishes', color: 'teal' }

    expect(await list(cookie)).toHaveLength(2)
    expect((await request(app).post('/api/positions').set('Cookie', cookie).send(input)).status).toBe(403)
    expect((await request(app).put(`/api/positions/${id}`).set('Cookie', cookie).send(input)).status).toBe(403)
    expect((await request(app).delete(`/api/positions/${id}`).set('Cookie', cookie)).status).toBe(403)
    expect(await list()).toHaveLength(2)
  })

  it('needs a login', async () => {
    expect((await request(app).get('/api/positions')).status).toBe(401)
  })

  it('adds one', async () => {
    const res = await add({ name: ' Dishes ', color: 'teal' })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ id: expect.any(String), name: 'Dishes', color: 'teal' })
    expect((await list()).map((position) => position.name)).toEqual(['Bar', 'Dishes', 'Kitchen'])
  })

  it('needs a name and one of the fixed colors', async () => {
    expect((await add({ name: '  ', color: 'teal' })).status).toBe(400)
    expect((await add({ name: 'Dishes', color: '#ff0000' })).status).toBe(400)
  })

  it('does not add the same name twice, also not with other capitals', async () => {
    const res = await add({ name: 'bar', color: 'teal' })

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('POSITION_EXISTS')
  })

  it('brings a removed one back when you add it again, with the new color', async () => {
    const id = await idOf('Kitchen')
    expect((await remove(id)).status).toBe(204)

    const res = await add({ name: 'kitchen', color: 'pink' })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ id, name: 'kitchen', color: 'pink' })
  })

  it('changes the name and the color', async () => {
    const id = await idOf('Kitchen')

    const res = await change(id, { name: 'Dishes', color: 'teal' })

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ id, name: 'Dishes', color: 'teal' })
  })

  it('lets you change only the color, or only the capitals', async () => {
    const id = await idOf('Bar')

    expect((await change(id, { name: 'Bar', color: 'orange' })).status).toBe(200)
    expect((await change(id, { name: 'BAR', color: 'orange' })).status).toBe(200)
  })

  it('does not change the name to one that is in use', async () => {
    const id = await idOf('Bar')

    expect((await change(id, { name: 'kitchen', color: 'blue' })).body.error.code).toBe('POSITION_EXISTS')

    await remove(await idOf('Kitchen'))
    await add({ name: 'Floor', color: 'green' })

    expect((await change(id, { name: 'kitchen', color: 'blue' })).body.error.code).toBe('POSITION_WAS_REMOVED')
  })

  it('keeps a removed one in the database, for the shifts that have it', async () => {
    const id = await idOf('Kitchen')

    expect((await remove(id)).status).toBe(204)

    expect((await list()).map((position) => position.name)).toEqual(['Bar'])
    expect(await idOf('Kitchen')).toBe(id)
    // It is gone for the app, so you can't change or remove it again
    expect((await change(id, { name: 'Kitchen', color: 'pink' })).status).toBe(404)
    expect((await remove(id)).status).toBe(404)
  })

  it('does not remove the last one', async () => {
    await remove(await idOf('Kitchen'))

    const res = await remove(await idOf('Bar'))

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('LAST_POSITION')
    expect(await list()).toHaveLength(1)
  })

  it('keeps one when two people remove the last two at the same moment', async () => {
    const [bar, kitchen] = [await idOf('Bar'), await idOf('Kitchen')]

    const results = await Promise.all([remove(bar), remove(kitchen)])

    expect(results.map((res) => res.status).sort()).toEqual([204, 409])
    expect(await list()).toHaveLength(1)
  })
})
