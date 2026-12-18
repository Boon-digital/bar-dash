import { asc, eq } from 'drizzle-orm'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { company, emailLogs, positions, shifts, users } from '@bardash/shared'
import { createUser, first, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'
import { MailError, mailer, type Mail } from '../../../src/lib/mailer.ts'

// Publishing a week, and the emails about the roster (decisions 172-185). No email leaves your computer:
// mailer.send is replaced, and remembers what it was asked to send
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

// Week 49 of 2099: Monday 30 November to Sunday 6 December. Far away, so it is never in the past
const monday = '2099-11-30'
const friday = '2099-12-04'
const sunday = '2099-12-06'
const nextFriday = '2099-12-11'

const input = (change: object = {}) => ({
  userId: lisa.id,
  positionId: bar.id,
  date: friday,
  startTime: '18:00',
  endTime: '23:00',
  status: 'draft',
  notes: '',
  ...change,
})

const url = '/api/shifts'
const add = async (change?: object) =>
  (await request(app).post(url).set('Cookie', adminCookie).send(input(change))).body as { id: string }
// Most shifts here are published, and a published shift can't become a draft again
const change = (id: string, changes: object, emailTo: string[] = []) =>
  request(app)
    .put(`${url}/${id}`)
    .set('Cookie', adminCookie)
    .send({ ...input({ status: 'published', ...changes }), emailTo })
const remove = (id: string, email: boolean) =>
  request(app).delete(`${url}/${id}`).query({ email }).set('Cookie', adminCookie)
const publish = (email: boolean, from = monday, to = sunday, cookie = adminCookie) =>
  request(app).post(`${url}/publish`).set('Cookie', cookie).send({ from, to, email })

const rowOf = (id: string) =>
  first(
    db
      .select()
      .from(shifts)
      .where(eq(shifts.id, id)),
  )
const log = () =>
  db
    .select()
    .from(emailLogs)
    .orderBy(asc(emailLogs.toAddress))
const mailTo = (address: string) => sent.find((mail) => mail.to === address)

describe('publishing a week', () => {
  it('publishes the drafts of those days only, and remembers when', async () => {
    const thisWeek = await add()
    const nextWeek = await add({ date: nextFriday })

    const res = await publish(false)

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ published: 1, notSentTo: [] })
    expect(await rowOf(thisWeek.id)).toMatchObject({ status: 'published', publishedAt: expect.any(Date) })
    expect(await rowOf(nextWeek.id)).toMatchObject({ status: 'draft', publishedAt: null })
    expect(sent).toEqual([])
  })

  it('emails everyone with a new shift once, with their whole week. Also the manager who clicked', async () => {
    await add({ date: monday })
    await add()
    await add({ userId: admin.id, positionId: kitchen.id })
    await add({ userId: tom.id, status: 'published' })

    await publish(true)

    // Tom's shift was already published: nothing new for him
    expect(sent.map((mail) => mail.to).sort()).toEqual(['lisa@test.local', 'mark@test.local'])
    // Nothing chosen in Settings: Dutch. Only the first name
    expect(mailTo('lisa@test.local')).toMatchObject({
      subject: 'Je rooster voor week 49',
      text: expect.stringContaining('Hoi Lisa,'),
    })
    expect(mailTo('lisa@test.local')!.text).toContain('ma 30 nov · 18:00–23:00 · Bar · Nieuw')
    expect(mailTo('lisa@test.local')!.text).toContain('vr 4 dec · 18:00–23:00 · Bar · Nieuw')
    expect(mailTo('lisa@test.local')!.text).toContain('/roster?date=2099-11-30')
    expect(await log()).toMatchObject([
      {
        userId: lisa.id,
        toAddress: 'lisa@test.local',
        weekStart: monday,
        sentBy: admin.id,
        resendId: expect.any(String),
      },
      {
        userId: admin.id,
        toAddress: 'mark@test.local',
        weekStart: monday,
        sentBy: admin.id,
        resendId: expect.any(String),
      },
    ])
  })

  it('still publishes when the email fails, and says for whom it failed', async () => {
    vi.spyOn(mailer, 'send').mockRejectedValue(new MailError('Sending email is not set up on this server'))
    const shift = await add()

    const res = await publish(true)

    expect(res.body).toEqual({ published: 1, notSentTo: ['Lisa de Vries'] })
    expect((await rowOf(shift.id)).status).toBe('published')
    expect(await log()).toMatchObject([
      { userId: lisa.id, resendId: null, error: 'Sending email is not set up on this server' },
    ])
  })

  it('is only for managers', async () => {
    expect((await publish(true, monday, sunday, lisaCookie)).status).toBe(403)
  })
})

describe('changing a published shift', () => {
  it('emails the person the whole week, with what it was', async () => {
    await add({ date: monday, status: 'published' })
    const shift = await add({ status: 'published' })

    const res = await change(shift.id, { startTime: '19:00' }, [lisa.id])

    expect(res.body.notSentTo).toEqual([])
    expect(sent).toHaveLength(1)
    expect(sent[0]!.subject).toBe('Week 49 – je dienst op vrijdag is gewijzigd')
    expect(sent[0]!.text).toContain('ma 30 nov · 18:00–23:00 · Bar\n')
    expect(sent[0]!.text).toContain('vr 4 dec · 19:00–23:00 · Bar · Gewijzigd (was 18:00–23:00)')
  })

  it('writes the email in the language the person chose', async () => {
    await db
      .update(users)
      .set({ language: 'en' })
      .where(eq(users.id, lisa.id))
    const shift = await add({ status: 'published' })

    await change(shift.id, { date: '2099-12-03', positionId: kitchen.id }, [lisa.id])

    expect(sent[0]!.subject).toBe('Week 49 – your Thursday shift changed')
    expect(sent[0]!.text).toContain('Thu 3 Dec · 18:00–23:00 · Kitchen · Changed (was Fri 4 Dec, Bar)')
  })

  it('emails both people when it goes to someone else (Lisa → Tom)', async () => {
    const shift = await add({ status: 'published' })

    await change(shift.id, { userId: tom.id }, [lisa.id, tom.id])

    expect(mailTo('lisa@test.local')!.subject).toBe('Week 49 – je dienst op vrijdag is geannuleerd')
    expect(mailTo('lisa@test.local')!.text).toContain('vr 4 dec · 18:00–23:00 · Bar · Geannuleerd')
    expect(mailTo('tom@test.local')!.subject).toBe('Week 49 – nieuwe dienst op vrijdag')
  })

  it('only emails the people the dialog asked for, e.g. not Lisa when she is marked sick', async () => {
    const shift = await add({ status: 'published' })

    await change(shift.id, { userId: tom.id }, [tom.id])

    expect(sent.map((mail) => mail.to)).toEqual(['tom@test.local'])
  })

  it('never emails someone whose week did not change', async () => {
    const shift = await add({ status: 'published' })

    // Nothing changed, and Tom has nothing to do with this shift
    await change(shift.id, {}, [lisa.id, tom.id])

    expect(sent).toEqual([])
  })

  it('does not email about a draft: the staff never saw it', async () => {
    const shift = await add()

    await change(shift.id, { startTime: '19:00', status: 'draft' }, [lisa.id])

    expect(sent).toEqual([])
  })

  it('publishing one shift with the switch emails it as new, and remembers when', async () => {
    const shift = await add()

    await change(shift.id, { status: 'published' }, [lisa.id])

    expect(sent[0]!.subject).toBe('Week 49 – nieuwe dienst op vrijdag')
    expect((await rowOf(shift.id)).publishedAt).toEqual(expect.any(Date))
  })

  it('also when you add it as published right away', async () => {
    const res = await request(app)
      .post(url)
      .set('Cookie', adminCookie)
      .send({ ...input({ status: 'published' }), emailTo: [lisa.id] })

    expect(res.status).toBe(201)
    expect(sent[0]!.subject).toBe('Week 49 – nieuwe dienst op vrijdag')
  })
})

describe('deleting a published shift', () => {
  it('emails the person that it is cancelled, when you ask for it', async () => {
    const shift = await add({ status: 'published' })

    const res = await remove(shift.id, true)

    expect(res.body).toEqual({ notSentTo: [] })
    expect(sent[0]!.subject).toBe('Week 49 – je dienst op vrijdag is geannuleerd')
    expect(sent[0]!.text).toContain('Je hebt deze week geen diensten.')
  })

  it('stays quiet otherwise, and for a draft', async () => {
    const published = await add({ status: 'published' })
    const draft = await add()

    await remove(published.id, false)
    await remove(draft.id, true)

    expect(sent).toEqual([])
  })
})
