import { eq } from 'drizzle-orm'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { company, positions, scheduleExceptions, shifts, users } from '@bardash/shared'
import { createUser, first, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'

const app = createApp()

let admin: { id: string }
let lisa: { id: string }
let tom: { id: string }
let bar: { id: string }
let kitchen: { id: string }
let adminCookie: string
let lisaCookie: string

beforeEach(async () => {
  await resetDatabase()
  await db.delete(positions)
  await db
    .update(company)
    .set({ timezone: 'Europe/Amsterdam' })
  bar = await createPosition('Bar')
  kitchen = await createPosition('Kitchen')
  admin = await createUser({ name: 'Admin', role: 'admin' })
  lisa = await createUser({ name: 'Lisa' })
  tom = await createUser({ name: 'Tom' })
  adminCookie = await loginCookie(admin)
  lisaCookie = await loginCookie(lisa)
})

function createPosition(name: string) {
  return first(
    db
      .insert(positions)
      .values({ name, color: 'blue' })
      .returning(),
  )
}

// A Friday far away, so it is never in the past
const friday = '2099-12-04'
const saturday = '2099-12-05'

const input = (change: object = {}) => ({
  userId: lisa.id,
  positionId: bar.id,
  date: friday,
  startTime: '18:00',
  endTime: '02:00',
  status: 'draft',
  notes: '',
  ...change,
})

const url = '/api/shifts'
const list = (from = friday, to = from, cookie = adminCookie) =>
  request(app).get(url).query({ from, to }).set('Cookie', cookie)
const add = (change?: object, cookie = adminCookie) => request(app).post(url).set('Cookie', cookie).send(input(change))
const change = (id: string, changes?: object, cookie = adminCookie) =>
  request(app).put(`${url}/${id}`).set('Cookie', cookie).send(input(changes))
const remove = (id: string, cookie = adminCookie) => request(app).delete(`${url}/${id}`).set('Cookie', cookie)
const addDrafts = (shifts: object[], cookie = adminCookie) =>
  request(app).post(`${url}/drafts`).set('Cookie', cookie).send({ shifts })

const rowOf = (id: string) =>
  first(
    db
      .select()
      .from(shifts)
      .where(eq(shifts.id, id)),
  )

// The API refuses a shift in the past, so this one goes straight into the database. It was 1 January 2020, 18:00-23:00
function createOldShift() {
  return first(
    db
      .insert(shifts)
      .values({
        userId: lisa.id,
        positionId: bar.id,
        startsAt: new Date('2020-01-01T17:00:00Z'),
        endsAt: new Date('2020-01-01T22:00:00Z'),
        status: 'published',
        createdBy: admin.id,
      })
      .returning(),
  )
}
const oldTimes = { date: '2020-01-01', startTime: '18:00', endTime: '23:00', status: 'published' }

describe('who may do what', () => {
  it('needs a login', async () => {
    expect((await request(app).get(url).query({ from: friday, to: friday })).status).toBe(401)
    expect((await request(app).post(url).send(input())).status).toBe(401)
  })

  it('lets the staff read, but not change', async () => {
    const { id } = (await add()).body

    expect((await list(friday, friday, lisaCookie)).status).toBe(200)
    expect((await add({ userId: tom.id }, lisaCookie)).status).toBe(403)
    expect((await change(id, {}, lisaCookie)).status).toBe(403)
    expect((await remove(id, lisaCookie)).status).toBe(403)
    expect((await addDrafts([input()], lisaCookie)).status).toBe(403)
  })

  it('shows the staff the published shifts of the whole team, but no drafts', async () => {
    await add({ status: 'draft' })
    await add({ userId: tom.id, status: 'published' })

    const forStaff = (await list(friday, friday, lisaCookie)).body.data
    const forAdmin = (await list()).body.data

    expect(forStaff.map((shift: { person: { name: string } }) => shift.person.name)).toEqual(['Tom'])
    expect(forAdmin).toHaveLength(2)
  })
})

describe('listing shifts', () => {
  it('puts a shift on the day it starts, also when it ends the next day', async () => {
    await add()

    expect((await list(friday)).body.data).toHaveLength(1)
    expect((await list(saturday)).body.data).toHaveLength(0)
  })

  it('uses the days of the bar: just after midnight in Amsterdam is still the day before in UTC', async () => {
    await add({ date: saturday, startTime: '00:15', endTime: '04:00' })

    expect((await list(friday)).body.data).toHaveLength(0)
    expect((await list(saturday)).body.data).toHaveLength(1)
  })

  it('counts the first and the last day, in the order they start', async () => {
    await add({ date: saturday })
    await add({ date: friday })
    await add({ date: '2099-12-06' })

    const { data } = (await list(friday, saturday)).body

    expect(data.map((shift: { date: string }) => shift.date)).toEqual([friday, saturday])
  })

  it('needs two dates in the right order', async () => {
    expect((await request(app).get(url).set('Cookie', adminCookie)).status).toBe(400)
    expect((await list(saturday, friday)).status).toBe(400)
  })

  it('still shows the names when the person and the position are removed', async () => {
    await add()
    await db
      .update(users)
      .set({ deletedAt: new Date() })
      .where(eq(users.id, lisa.id))
    await db
      .update(positions)
      .set({ deletedAt: new Date() })
      .where(eq(positions.id, bar.id))

    const [shift] = (await list()).body.data

    expect(shift.person.name).toBe('Lisa')
    expect(shift.position.name).toBe('Bar')
  })
})

describe('adding a shift', () => {
  it('gives back what you filled in, with the names', async () => {
    const res = await add({ notes: ' You open the bar ' })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      id: expect.any(String),
      person: { id: lisa.id, name: 'Lisa' },
      position: { id: bar.id, name: 'Bar', color: 'blue' },
      date: friday,
      startTime: '18:00',
      endTime: '02:00',
      status: 'draft',
      notes: 'You open the bar',
      // Nobody got an email, so there is nobody it failed for
      notSentTo: [],
    })
    expect((await rowOf(res.body.id)).createdBy).toBe(admin.id)
  })

  it('saves the exact moment, in winter and in summer time', async () => {
    const winter = (await add()).body
    const summer = (await add({ date: '2099-07-03' })).body

    expect((await rowOf(winter.id)).startsAt.toISOString()).toBe('2099-12-04T17:00:00.000Z')
    expect((await rowOf(winter.id)).endsAt.toISOString()).toBe('2099-12-05T01:00:00.000Z')
    expect((await rowOf(summer.id)).startsAt.toISOString()).toBe('2099-07-03T16:00:00.000Z')
  })

  it('refuses a shift that is already over', async () => {
    const res = await add(oldTimes)

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('SHIFT_IN_PAST')
  })

  it('refuses someone who is removed, a developer, and a removed position', async () => {
    const developer = await createUser({ role: 'developer' })
    await db
      .update(users)
      .set({ deletedAt: new Date() })
      .where(eq(users.id, tom.id))
    await db
      .update(positions)
      .set({ deletedAt: new Date() })
      .where(eq(positions.id, kitchen.id))

    expect((await add({ userId: tom.id })).status).toBe(404)
    expect((await add({ userId: developer.id })).status).toBe(404)
    expect((await add({ positionId: kitchen.id })).status).toBe(404)
  })
})

describe('two shifts of the same person', () => {
  it('is allowed, also at the same time: the roster shows a warning', async () => {
    await add()

    expect((await add({ startTime: '20:00', endTime: '23:00', positionId: kitchen.id })).status).toBe(201)
    expect((await list()).body.data).toHaveLength(2)
  })
})

describe('adding many drafts at once', () => {
  const nameAndStatus = (shift: { person: { name: string }; status: string }) => [shift.person.name, shift.status]

  it('saves them all as drafts, also when you ask for published', async () => {
    const res = await addDrafts([input(), input({ userId: tom.id, date: saturday, status: 'published' })])

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ added: 2 })
    expect((await list(friday, saturday)).body.data.map(nameAndStatus)).toEqual([
      ['Lisa', 'draft'],
      ['Tom', 'draft'],
    ])
  })

  it('saves none of them when one is wrong', async () => {
    const res = await addDrafts([input(), input(oldTimes)])

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('SHIFT_IN_PAST')
    expect((await list()).body.data).toEqual([])
  })

  it('adds nothing for an empty list', async () => {
    expect((await addDrafts([])).body).toEqual({ added: 0 })
  })
})

describe('changing a shift', () => {
  it('changes everything, also the person', async () => {
    const { id } = (await add()).body

    const res = await change(id, {
      userId: tom.id,
      positionId: kitchen.id,
      date: saturday,
      startTime: '12:00',
      endTime: '17:30',
      status: 'published',
    })

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      id,
      person: { name: 'Tom' },
      position: { name: 'Kitchen' },
      date: saturday,
      startTime: '12:00',
      endTime: '17:30',
      status: 'published',
    })
  })

  it('can be published, but not become a draft again', async () => {
    const { id } = (await add()).body

    expect((await change(id, { status: 'published' })).body.status).toBe('published')
    expect((await change(id, { status: 'draft' })).status).toBe(400)
    expect((await rowOf(id)).status).toBe('published')
  })

  it('keeps a removed person and position, but you cannot pick them again', async () => {
    const { id } = (await add()).body
    const other = (await add({ userId: tom.id, positionId: kitchen.id })).body
    await db
      .update(users)
      .set({ deletedAt: new Date() })
      .where(eq(users.id, lisa.id))
    await db
      .update(positions)
      .set({ deletedAt: new Date() })
      .where(eq(positions.id, bar.id))

    expect((await change(id, { notes: 'Find someone else' })).status).toBe(200)
    expect((await change(other.id, { userId: lisa.id, positionId: kitchen.id, date: saturday })).status).toBe(404)
    expect((await change(other.id, { userId: tom.id, positionId: bar.id })).status).toBe(404)
  })

  it('cannot move to the past', async () => {
    const { id } = (await add()).body

    expect((await change(id, oldTimes)).body.error.code).toBe('SHIFT_IN_PAST')
  })

  it('only changes the note when the shift is over', async () => {
    const { id } = await createOldShift()

    const note = await change(id, { ...oldTimes, notes: 'Broke a glass' })
    const time = await change(id, { ...oldTimes, endTime: '22:00' })
    const person = await change(id, { ...oldTimes, userId: tom.id })

    expect(note.status).toBe(200)
    expect(note.body.notes).toBe('Broke a glass')
    expect(time.body.error.code).toBe('SHIFT_IN_PAST')
    expect(person.body.error.code).toBe('SHIFT_IN_PAST')
  })

  it('does not find one that does not exist', async () => {
    expect((await change(admin.id)).status).toBe(404)
  })
})

describe('deleting a shift', () => {
  it('really deletes a draft', async () => {
    const { id } = (await add()).body

    expect((await remove(id)).status).toBe(200)

    expect(
      await db
        .select()
        .from(shifts),
    ).toHaveLength(0)
  })

  it('keeps a published one as cancelled, and nobody sees it any more', async () => {
    const { id } = (await add({ status: 'published' })).body

    expect((await remove(id)).status).toBe(200)

    expect((await rowOf(id)).status).toBe('cancelled')
    expect((await list()).body.data).toHaveLength(0)
    expect((await list(friday, friday, lisaCookie)).body.data).toHaveLength(0)
    // It is gone for the app, so you can't change or delete it again
    expect((await change(id)).status).toBe(404)
    expect((await remove(id)).status).toBe(404)
  })

  it('does not delete one that is over', async () => {
    const { id } = await createOldShift()

    expect((await remove(id)).body.error.code).toBe('SHIFT_IN_PAST')
    expect((await rowOf(id)).status).toBe('published')
  })
})

describe('the people you can plan', () => {
  const people = (cookie: string, from?: string) =>
    request(app).get(`${url}/people`).query({ from }).set('Cookie', cookie)

  it('is everyone except developers, also when a developer asks', async () => {
    const developer = await createUser({ name: 'Dev', role: 'developer' })

    const { data } = (await people(await loginCookie(developer))).body

    expect(data.map((person: { name: string }) => person.name)).toEqual(['Admin', 'Lisa', 'Tom'])
  })

  it('is not for the staff, because the reasons are private', async () => {
    expect((await people(lisaCookie)).status).toBe(403)
  })

  it('has the exceptions of a week in the past when you ask for them', async () => {
    const sick = { startDate: '2020-01-01', endDate: '2020-01-02', reason: 'sick' }
    await db
      .insert(scheduleExceptions)
      .values({ ...sick, userId: lisa.id, createdBy: admin.id })
    const exceptionsOfLisa = async (from?: string) =>
      (await people(adminCookie, from)).body.data.find((person: { id: string }) => person.id === lisa.id).exceptions

    expect(await exceptionsOfLisa()).toEqual([])
    expect(await exceptionsOfLisa('2020-01-02')).toMatchObject([sick])
    expect(await exceptionsOfLisa('2020-01-03')).toEqual([])
  })
})
