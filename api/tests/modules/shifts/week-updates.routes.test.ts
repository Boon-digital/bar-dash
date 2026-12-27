import { asc, eq } from 'drizzle-orm'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { company, emailLogs, positions, publishedWeeks, toldWeeks, users } from '@bardash/shared'
import { createUser, first, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'
import { MailError, mailer, type Mail } from '../../../src/lib/mailer.ts'

// mailer.send is replaced, so no email leaves your computer
const app = createApp()

let admin: { id: string }
let lisa: { id: string }
let tom: { id: string }
let bar: { id: string }
let kitchen: { id: string }
let adminCookie: string
let lisaCookie: string
let sent: Mail[]

beforeEach(async () => {
  await resetDatabase()
  await db.delete(positions)
  await db.delete(publishedWeeks)
  await db
    .update(company)
    .set({ name: 'De Kroeg', timezone: 'Europe/Amsterdam' })
  bar = await createPosition('Bar')
  kitchen = await createPosition('Kitchen')
  admin = await createUser({ name: 'Mark Manager', role: 'admin', email: 'mark@test.local' })
  lisa = await createUser({ name: 'Lisa de Vries', email: 'lisa@test.local' })
  tom = await createUser({ name: 'Tom Bakker', email: 'tom@test.local' })
  adminCookie = await loginCookie(admin)
  lisaCookie = await loginCookie(lisa)
  sent = []
  vi.spyOn(mailer, 'send').mockImplementation(async (mails) => {
    sent.push(...mails)

    return mails.map((_, index) => `resend-${index}`)
  })
  await publish(monday)
  await publish(nextFriday)
})

afterEach(() => {
  vi.restoreAllMocks()
})

function createPosition(name: string) {
  return first(
    db
      .insert(positions)
      .values({ name, color: 'blue' })
      .returning(),
  )
}

const monday = '2099-11-30'
const friday = '2099-12-04'
const nextFriday = '2099-12-11'

const input = (change: object = {}) => ({
  userId: lisa.id,
  positionId: bar.id,
  date: friday,
  startTime: '18:00',
  endTime: '23:00',
  notes: '',
  ...change,
})

const url = '/api/shifts'
const add = async (change?: object) =>
  (await request(app).post(url).set('Cookie', adminCookie).send(input(change))).body as {
    id: string
  }
const change = (id: string, changes: object = {}) =>
  request(app).put(`${url}/${id}`).set('Cookie', adminCookie).send(input(changes))
const remove = (id: string) => request(app).delete(`${url}/${id}`).set('Cookie', adminCookie)
const publish = (day = monday) => request(app).post(`${url}/publish`).set('Cookie', adminCookie).send({ day })
const week = (day = monday, cookie = adminCookie) =>
  request(app).get(`${url}/week`).query({ day }).set('Cookie', cookie)
const updates = async (day?: string) => (await week(day)).body.updates
const send = (day = monday, cookie = adminCookie) =>
  request(app).post(`${url}/updates`).set('Cookie', cookie).send({ day })

// Everyone knows their week, so only what happens after this counts
async function tellEveryone() {
  await send()
  sent = []
}

const log = () =>
  db
    .select()
    .from(emailLogs)
    .orderBy(asc(emailLogs.toAddress))
const mailTo = (address: string) => sent.find((mail) => mail.to === address)

describe('who needs an update', () => {
  it('is everyone with a published shift they were not told about, by name', async () => {
    await add({ userId: tom.id })
    const { id } = await add()
    await add({ userId: admin.id, date: nextFriday })

    // Any day of the week works
    const data = await updates(friday)

    expect(data).toMatchObject([{ person: { name: 'Lisa de Vries' } }, { person: { name: 'Tom Bakker' } }])
    expect(data[0]).toEqual({
      person: { id: lisa.id, name: 'Lisa de Vries' },
      changes: [
        {
          kind: 'new',
          shift: {
            id,
            date: friday,
            startTime: '18:00',
            endTime: '23:00',
            position: { id: bar.id, name: 'Bar' },
            notes: '',
          },
        },
      ],
    })
  })

  it('is nobody while the week is a draft: the staff can not see it', async () => {
    await add({ date: '2099-12-18' })

    expect((await week('2099-12-18')).body).toEqual({ isPublished: false, updates: [] })
    expect((await send('2099-12-18')).body).toEqual({ sent: 0 })

    await publish('2099-12-18')

    expect((await week('2099-12-18')).body).toMatchObject({ isPublished: true, updates: [{ person: { id: lisa.id } }] })
    expect(sent).toEqual([])
  })

  it('does not count someone who was removed', async () => {
    await add()
    await db
      .update(users)
      .set({ deletedAt: new Date() })
      .where(eq(users.id, lisa.id))

    expect(await updates()).toEqual([])
  })

  it('is nobody after sending, or when you change something back', async () => {
    const shift = await add()
    await tellEveryone()

    expect(await updates()).toEqual([])

    await change(shift.id, { startTime: '19:00' })
    expect(await updates()).toMatchObject([{ person: { id: lisa.id }, changes: [{ kind: 'changed' }] }])

    await change(shift.id)
    expect(await updates()).toEqual([])
  })

  it('cancels in the old week and is new in the other week when a shift moves there', async () => {
    const shift = await add()
    await tellEveryone()

    await change(shift.id, { date: nextFriday })

    expect(await updates()).toMatchObject([{ changes: [{ kind: 'cancelled' }] }])
    expect(await updates(nextFriday)).toMatchObject([{ changes: [{ kind: 'new' }] }])
  })

  it('is only for managers', async () => {
    expect((await week(monday, lisaCookie)).status).toBe(403)
    expect((await send(monday, lisaCookie)).status).toBe(403)
  })
})

describe('sending the updates', () => {
  it('emails everyone once, with their whole week. Also the manager who clicked', async () => {
    await add({ date: monday })
    await add()
    await add({ userId: admin.id, positionId: kitchen.id })

    const res = await send()

    expect(res.body).toEqual({ sent: 2 })
    expect(sent.map((mail) => mail.to).sort()).toEqual(['lisa@test.local', 'mark@test.local'])
    expect(mailTo('lisa@test.local')).toMatchObject({
      subject: 'Je rooster voor week 49',
      text: expect.stringContaining('Hoi Lisa,'),
    })
    expect(mailTo('lisa@test.local')!.text).toContain('ma 30 nov · 18:00–23:00 · Bar · Nieuw')
    expect(mailTo('lisa@test.local')!.text).toContain('vr 4 dec · 18:00–23:00 · Bar · Nieuw')
    expect(mailTo('lisa@test.local')!.text).toContain('/roster?date=2099-11-30')
    expect(await log()).toMatchObject([
      { userId: lisa.id, weekStart: monday, sentBy: admin.id, resendId: expect.any(String), error: null },
      { userId: admin.id, weekStart: monday, sentBy: admin.id, resendId: expect.any(String), error: null },
    ])
  })

  it('sends nothing the second time', async () => {
    await add()
    await tellEveryone()

    expect((await send()).body).toEqual({ sent: 0 })
    expect(sent).toEqual([])
  })

  it('makes one email of several changes, compared with the last email', async () => {
    await add({ date: monday })
    const shift = await add()
    await tellEveryone()
    await change(shift.id, { startTime: '19:00' })
    await change(shift.id, { startTime: '20:00' })

    await send()

    expect(sent).toHaveLength(1)
    expect(sent[0]!.subject).toBe('Week 49 – je dienst op vrijdag is gewijzigd')
    expect(sent[0]!.text).toContain('ma 30 nov · 18:00–23:00 · Bar\n')
    expect(sent[0]!.text).toContain('vr 4 dec · 20:00–23:00 · Bar · Gewijzigd (was 18:00–23:00)')
  })

  it('writes the email in the language the person chose', async () => {
    await db
      .update(users)
      .set({ language: 'en' })
      .where(eq(users.id, lisa.id))
    const shift = await add()
    await tellEveryone()
    await change(shift.id, { date: '2099-12-03', positionId: kitchen.id })

    await send()

    expect(sent[0]!.subject).toBe('Week 49 – your Thursday shift changed')
    expect(sent[0]!.text).toContain('Thu 3 Dec · 18:00–23:00 · Kitchen · Changed (was Fri 4 Dec, Bar)')
  })

  it('emails both people when a shift goes to someone else (Lisa → Tom)', async () => {
    const shift = await add()
    await add({ userId: tom.id, date: monday })
    await tellEveryone()
    await change(shift.id, { userId: tom.id })

    await send()

    expect(mailTo('lisa@test.local')!.subject).toBe('Week 49 – je dienst op vrijdag is geannuleerd')
    expect(mailTo('lisa@test.local')!.text).toContain('vr 4 dec · 18:00–23:00 · Bar · Geannuleerd')
    expect(mailTo('tom@test.local')!.subject).toBe('Week 49 – nieuwe dienst op vrijdag')
  })

  it('tells someone whose only shift is deleted that nothing is left', async () => {
    const shift = await add()
    await tellEveryone()
    await remove(shift.id)

    await send()

    expect(sent[0]!.subject).toBe('Week 49 – je dienst op vrijdag is geannuleerd')
    expect(sent[0]!.text).toContain('Je hebt deze week geen diensten.')
  })

  it('keeps everyone in the list when sending fails, and logs why', async () => {
    await add()
    vi.spyOn(mailer, 'send').mockRejectedValueOnce(new MailError('Sending email is not set up on this server'))

    const res = await send()

    expect(res.status).toBe(502)
    expect(res.body.error.code).toBe('EMAIL_NOT_SENT')
    expect(await log()).toMatchObject([
      { userId: lisa.id, resendId: null, error: 'Sending email is not set up on this server' },
    ])
    expect(
      await db
        .select()
        .from(toldWeeks),
    ).toEqual([])
    expect(await updates()).toHaveLength(1)
    expect((await send()).body).toEqual({ sent: 1 })
  })
})
