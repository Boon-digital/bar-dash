import { eq } from 'drizzle-orm'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { allDay, scheduleExceptions, todayIn } from '@bardash/shared'
import { createUser, first, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'

const app = createApp()

let admin: { id: string }
let lisa: { id: string }
let adminCookie: string

beforeEach(async () => {
  await resetDatabase()
  admin = await createUser({ name: 'Admin', role: 'admin' })
  lisa = await createUser({ name: 'Lisa' })
  adminCookie = await loginCookie(admin)
})

// The rules for dates and hours are tested in opening-hours.routes.test.ts: it is the same code
function day(days: number) {
  const date = new Date(`${todayIn('Europe/Amsterdam')}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)

  return date.toISOString().slice(0, 10)
}

const offOn = (startDate: string, endDate = startDate, reason = '') => ({
  startDate,
  endDate,
  startTime: null,
  endTime: null,
  reason,
})

const url = '/api/availability'
const friday = { dayOfWeek: 4, startTime: '17:00', endTime: '02:00' }

type Method = 'get' | 'put' | 'post' | 'delete'
const send = (method: Method, path: string, body?: object, cookie = adminCookie) =>
  request(app)[method](`${url}${path}`).set('Cookie', cookie).send(body)

async function personInList(id: string) {
  const { data } = (await send('get', '')).body

  return data.find((person: { id: string }) => person.id === id)
}

describe('/api/availability', () => {
  it('is only for people with the right, also reading', async () => {
    const cookie = await loginCookie(lisa)

    expect((await request(app).get(url)).status).toBe(401)
    expect((await send('get', '', undefined, cookie)).status).toBe(403)
    expect((await send('put', `/${lisa.id}/week`, [friday], cookie)).status).toBe(403)
    expect((await send('post', `/${lisa.id}/exceptions`, offOn(day(1)), cookie)).status).toBe(403)
  })

  it('lists everyone by name, with only their own hours', async () => {
    await send('put', `/${lisa.id}/week`, [friday])
    await send('post', `/${admin.id}/exceptions`, offOn(day(1), day(3), 'holiday'))
    await request(app)
      .put('/api/opening-hours/week')
      .set('Cookie', adminCookie)
      .send([{ ...friday, dayOfWeek: 1 }])

    const { data } = (await send('get', '')).body

    expect(data).toEqual([
      {
        id: admin.id,
        name: 'Admin',
        week: [],
        exceptions: [{ id: expect.any(String), ...offOn(day(1), day(3), 'holiday') }],
      },
      { id: lisa.id, name: 'Lisa', week: [friday], exceptions: [] },
    ])
  })

  it('does not change the hours of the bar or of someone else', async () => {
    const barWeek = [{ ...friday, dayOfWeek: 1 }]
    await request(app).put('/api/opening-hours/week').set('Cookie', adminCookie).send(barWeek)
    await send('put', `/${admin.id}/week`, [friday])

    await send('put', `/${lisa.id}/week`, [])

    const bar = await request(app).get('/api/opening-hours/week').set('Cookie', adminCookie)
    expect(bar.body.data).toEqual(barWeek)
    expect((await personInList(admin.id)).week).toEqual([friday])
  })

  it('hides developers from an admin', async () => {
    const developer = await createUser({ role: 'developer' })

    expect(await personInList(developer.id)).toBeUndefined()
    expect((await send('put', `/${developer.id}/week`, [friday])).status).toBe(404)
    expect((await send('post', `/${developer.id}/exceptions`, offOn(day(1)))).status).toBe(404)
  })

  it('starts a new person with all day on every day', async () => {
    const invited = await request(app)
      .post('/api/users')
      .set('Cookie', adminCookie)
      .send({ email: 'new@bardash.test', name: 'New', role: 'user' })

    const { week } = await personInList(invited.body.id)

    expect(week).toEqual([0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, ...allDay })))
  })

  it('does not list someone who was removed', async () => {
    await send('post', `/${lisa.id}/exceptions`, offOn(day(1)))
    await request(app).delete(`/api/users/${lisa.id}`).set('Cookie', adminCookie)

    expect(await personInList(lisa.id)).toBeUndefined()
    expect((await send('put', `/${lisa.id}/week`, [friday])).status).toBe(404)
  })
})

describe('/api/availability/:userId/exceptions', () => {
  it('adds, changes and removes one', async () => {
    const added = await send('post', `/${lisa.id}/exceptions`, offOn(day(1), day(1), 'sick'))
    expect(added.status).toBe(201)
    const path = `/${lisa.id}/exceptions/${added.body.id}`

    const changed = await send('put', path, { ...offOn(day(1)), startTime: '12:00', endTime: '18:00' })
    expect(changed.body).toMatchObject({ startTime: '12:00', endTime: '18:00', reason: '' })

    expect((await send('delete', path)).status).toBe(204)
    expect((await personInList(lisa.id)).exceptions).toEqual([])
    const saved = await first(
      db
        .select()
        .from(scheduleExceptions)
        .where(eq(scheduleExceptions.id, added.body.id)),
    )
    expect(saved).toMatchObject({ userId: lisa.id, createdBy: admin.id, deletedAt: expect.any(Date) })
  })

  it('needs the right person: not someone else, and not the bar', async () => {
    const { id } = (await send('post', `/${lisa.id}/exceptions`, offOn(day(1)))).body

    expect((await send('put', `/${admin.id}/exceptions/${id}`, offOn(day(2)))).status).toBe(404)
    expect((await send('delete', `/${admin.id}/exceptions/${id}`)).status).toBe(404)
    const bar = await request(app).delete(`/api/opening-hours/exceptions/${id}`).set('Cookie', adminCookie)
    expect(bar.status).toBe(404)
    expect((await personInList(lisa.id)).exceptions).toHaveLength(1)
  })

  it('can be sick during a holiday, but not have two different hours at the same time', async () => {
    const add = (body: object) => send('post', `/${lisa.id}/exceptions`, body)

    expect((await add(offOn(day(1), day(5), 'holiday'))).status).toBe(201)
    expect((await add(offOn(day(2), day(2), 'sick'))).status).toBe(201)
    expect((await add({ ...offOn(day(8)), startTime: '12:00', endTime: '18:00' })).status).toBe(201)
    expect((await add({ ...offOn(day(8)), ...allDay })).body.error.code).toBe('EXCEPTION_CLASH')
  })

  it('does not take a reason that someone typed', async () => {
    expect((await send('post', `/${lisa.id}/exceptions`, offOn(day(1), day(1), 'Broke a leg'))).status).toBe(400)
  })
})
