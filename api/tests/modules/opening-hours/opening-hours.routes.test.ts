import { eq } from 'drizzle-orm'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { scheduleExceptions, scheduleHours, todayIn } from '@bardash/shared'
import { createUser, first, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'

const app = createApp()

let admin: { id: string }
let adminCookie: string

beforeEach(async () => {
  // Also empties the two tables with hours, because they point to users
  await resetDatabase()
  admin = await createUser({ role: 'admin' })
  adminCookie = await loginCookie(admin)
})

// A date like "2026-12-24", this many days from today. So these tests also work next year
function day(days: number) {
  const date = new Date(`${todayIn('Europe/Amsterdam')}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)

  return date.toISOString().slice(0, 10)
}

const closedOn = (startDate: string, endDate = startDate) => ({
  startDate,
  endDate,
  startTime: null,
  endTime: null,
  reason: '',
})
const openOn = (date: string, startTime: string, endTime: string) => ({ ...closedOn(date), startTime, endTime })

const url = '/api/opening-hours'
const get = (path: string, cookie = adminCookie) => request(app).get(`${url}/${path}`).set('Cookie', cookie)
const saveWeek = (days: object[]) => request(app).put(`${url}/week`).set('Cookie', adminCookie).send(days)
const add = (body: object) => request(app).post(`${url}/exceptions`).set('Cookie', adminCookie).send(body)
const change = (id: string, body: object) =>
  request(app).put(`${url}/exceptions/${id}`).set('Cookie', adminCookie).send(body)
const remove = (id: string) => request(app).delete(`${url}/exceptions/${id}`).set('Cookie', adminCookie)

const tuesday = { dayOfWeek: 1, startTime: '16:00', endTime: '01:00' }
const friday = { dayOfWeek: 4, startTime: '16:00', endTime: '02:00' }

describe('/api/opening-hours', () => {
  it('needs a login', async () => {
    expect((await request(app).get(`${url}/week`)).status).toBe(401)
    expect((await request(app).get(`${url}/exceptions`)).status).toBe(401)
  })

  it('lets a normal user read them, but not change them', async () => {
    const cookie = await loginCookie(await createUser({ role: 'user' }))
    const { id } = (await add(closedOn(day(1)))).body
    const asUser = (method: 'put' | 'post' | 'delete', path: string) =>
      request(app)[method](`${url}/${path}`).set('Cookie', cookie)

    expect((await get('week', cookie)).status).toBe(200)
    expect((await get('exceptions', cookie)).body.data).toHaveLength(1)
    expect((await asUser('put', 'week').send([friday])).status).toBe(403)
    expect((await asUser('post', 'exceptions').send(closedOn(day(2)))).status).toBe(403)
    expect((await asUser('put', `exceptions/${id}`).send(closedOn(day(2)))).status).toBe(403)
    expect((await asUser('delete', `exceptions/${id}`)).status).toBe(403)
  })

  it('never shows or changes the hours of the staff', async () => {
    const person = await createUser()
    await db
      .insert(scheduleHours)
      .values({ userId: person.id, dayOfWeek: 2, startTime: '09:00', endTime: '17:00' })
    const sick = await first(
      db
        .insert(scheduleExceptions)
        .values({ userId: person.id, startDate: day(1), endDate: day(1), reason: 'Sick', createdBy: admin.id })
        .returning(),
    )

    await saveWeek([friday])

    expect((await get('week')).body.data).toEqual([friday])
    expect((await get('exceptions')).body.data).toEqual([])
    expect(
      await db
        .select()
        .from(scheduleHours),
    ).toHaveLength(2)
    // The bar can be closed on a day that someone is sick
    expect((await add(closedOn(day(1)))).status).toBe(201)
    expect((await change(sick.id, closedOn(day(5)))).status).toBe(404)
    expect((await remove(sick.id)).status).toBe(404)
  })
})

describe('/api/opening-hours/week', () => {
  it('is closed on every day until someone fills it in', async () => {
    expect((await get('week')).body).toEqual({ data: [] })
  })

  it('saves the week, from Monday to Sunday', async () => {
    const res = await saveWeek([friday, tuesday])

    expect(res.status).toBe(200)
    expect(res.body.data).toEqual([tuesday, friday])
    expect((await get('week')).body.data).toEqual([tuesday, friday])
  })

  it('replaces the week that was there, also with closed on every day', async () => {
    await saveWeek([tuesday, friday])

    expect((await saveWeek([{ ...friday, endTime: '03:00' }])).body.data).toEqual([{ ...friday, endTime: '03:00' }])
    expect((await saveWeek([])).body.data).toEqual([])
  })

  it('does not take the same day twice', async () => {
    expect((await saveWeek([friday, friday])).status).toBe(400)
  })

  it('keeps one week when two people save at the same moment', async () => {
    await saveWeek([tuesday])

    await Promise.all([saveWeek([friday]), saveWeek([{ ...friday, startTime: '12:00' }])])

    expect((await get('week')).body.data).toHaveLength(1)
  })
})

describe('/api/opening-hours/exceptions', () => {
  it('adds one, and remembers who did it', async () => {
    const res = await add({ ...openOn(day(3), '17:00', '00:30'), reason: ' Party ' })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ id: expect.any(String), ...openOn(day(3), '17:00', '00:30'), reason: 'Party' })
    const saved = await first(
      db
        .select()
        .from(scheduleExceptions),
    )
    expect(saved).toMatchObject({ createdBy: admin.id, userId: null })
  })

  it('lists today and later, the first one on top', async () => {
    const old = { createdBy: admin.id, startDate: day(-9) }
    await db
      .insert(scheduleExceptions)
      .values([
        { ...old, endDate: day(-1), reason: 'Over' },
        { ...old, endDate: day(0), reason: 'Last day' },
      ])
    await add({ ...closedOn(day(5)), reason: 'Later' })
    await add({ ...closedOn(day(1)), reason: 'Tomorrow' })

    const { data } = (await get('exceptions')).body

    expect(data.map((exception: { reason: string }) => exception.reason)).toEqual(['Last day', 'Tomorrow', 'Later'])
  })

  it('has the ones of a week in the past when you ask for them', async () => {
    await db
      .insert(scheduleExceptions)
      .values({ createdBy: admin.id, startDate: '2020-01-01', endDate: '2020-01-02', reason: 'New year' })

    expect((await get('exceptions?from=2020-01-02')).body.data).toMatchObject([{ reason: 'New year' }])
    expect((await get('exceptions?from=2020-01-03')).body.data).toEqual([])
    expect((await get('exceptions?from=yesterday')).status).toBe(400)
  })

  it('does not take one that is over already', async () => {
    const res = await add(closedOn(day(-3), day(-1)))

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('EXCEPTION_IN_PAST')
    // It may have started already
    expect((await add(closedOn(day(-3), day(0)))).status).toBe(201)
  })

  it('can have two on one day when the hours do not overlap', async () => {
    expect((await add(openOn(day(1), '12:00', '15:00'))).status).toBe(201)
    expect((await add(openOn(day(1), '15:00', '17:00'))).status).toBe(201)
    expect((await add(openOn(day(1), '18:00', '01:00'))).status).toBe(201)
  })

  it.each([
    { what: 'the hours overlap', other: openOn(day(1), '14:00', '20:00') },
    { what: 'the hours overlap after midnight', other: openOn(day(1), '23:30', '03:00') },
    { what: 'the new one is closed all day', other: closedOn(day(0), day(4)) },
  ])('does not take two on one day when $what', async ({ other }) => {
    const existing = (await add({ ...openOn(day(1), '12:00', '00:30'), reason: 'Party' })).body

    const res = await add(other)

    expect(res.status).toBe(409)
    expect(res.body.error).toMatchObject({ code: 'EXCEPTION_CLASH', details: existing })
  })

  it('does not take one on a day that the bar is closed', async () => {
    await add(closedOn(day(1), day(3)))

    expect((await add(openOn(day(3), '12:00', '15:00'))).body.error.code).toBe('EXCEPTION_CLASH')
    expect((await add(openOn(day(4), '12:00', '15:00'))).status).toBe(201)
  })

  it('keeps one when two people add the same day at the same moment', async () => {
    const results = await Promise.all([add(closedOn(day(1))), add(closedOn(day(1)))])

    expect(results.map((res) => res.status).sort()).toEqual([201, 409])
  })

  it('changes one, and is not in its own way', async () => {
    const { id } = (await add(closedOn(day(1)))).body
    await add(closedOn(day(5)))

    const res = await change(id, openOn(day(1), '12:00', '15:00'))

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ id, ...openOn(day(1), '12:00', '15:00') })
    expect((await change(id, closedOn(day(5)))).body.error.code).toBe('EXCEPTION_CLASH')
  })

  it('removes one: the row stays, but the app does not use it any more', async () => {
    const { id } = (await add(closedOn(day(1)))).body

    expect((await remove(id)).status).toBe(204)

    expect((await get('exceptions')).body.data).toEqual([])
    const saved = await first(
      db
        .select()
        .from(scheduleExceptions)
        .where(eq(scheduleExceptions.id, id)),
    )
    expect(saved.deletedAt).not.toBeNull()
    // It is not in the way of a new one, and you can't change or remove it again
    expect((await add(closedOn(day(1)))).status).toBe(201)
    expect((await change(id, closedOn(day(8)))).status).toBe(404)
    expect((await remove(id)).status).toBe(404)
  })
})
