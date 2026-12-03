import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { company, type UserRole } from '@bardash/shared'
import { createUser, first, loginCookie, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'

const app = createApp()

// What the migration puts in the table
const newBar = { name: 'My bar', legalName: '', address: '', timezone: 'Europe/Amsterdam' }
const goudenBal = {
  name: 'De Gouden Bal',
  legalName: 'De Gouden Bal B.V.',
  address: 'Oudegracht 112, 3511 AV Utrecht',
  timezone: 'Europe/Amsterdam',
}

async function cookieOf(role: UserRole) {
  return loginCookie(await createUser({ role }))
}

beforeEach(async () => {
  await resetDatabase()
  // resetDatabase leaves the one row of this table alone, so put the first values back
  await db
    .update(company)
    .set(newBar)
})

describe('/api/company', () => {
  it('is there from the start, made by the migration', async () => {
    const res = await request(app)
      .get('/api/company')
      .set('Cookie', await cookieOf('admin'))

    expect(res.status).toBe(200)
    expect(res.body).toEqual(newBar)
    expect(await db.$count(company)).toBe(1)
  })

  it('needs a login', async () => {
    expect((await request(app).get('/api/company')).status).toBe(401)
    expect((await request(app).put('/api/company').send(goudenBal)).status).toBe(401)
  })

  it('lets a normal user read it, but not change it', async () => {
    const cookie = await cookieOf('user')

    expect((await request(app).get('/api/company').set('Cookie', cookie)).status).toBe(200)
    expect((await request(app).put('/api/company').set('Cookie', cookie).send(goudenBal)).status).toBe(403)

    const after = await first(
      db
        .select()
        .from(company),
    )
    expect(after.name).toBe('My bar')
  })

  it('saves the details', async () => {
    const cookie = await cookieOf('admin')

    const res = await request(app).put('/api/company').set('Cookie', cookie).send(goudenBal)

    expect(res.status).toBe(200)
    expect(res.body).toEqual(goudenBal)
    expect((await request(app).get('/api/company').set('Cookie', cookie)).body).toEqual(goudenBal)
    // Changed, not added
    expect(await db.$count(company)).toBe(1)
  })

  it('needs a name and a timezone that exists', async () => {
    const cookie = await cookieOf('admin')
    const put = (body: object) => request(app).put('/api/company').set('Cookie', cookie).send(body)

    expect((await put({ ...goudenBal, name: '  ' })).status).toBe(400)
    expect((await put({ ...goudenBal, timezone: '' })).status).toBe(400)
    expect((await put({ ...goudenBal, timezone: 'Europe/Utrecht' })).status).toBe(400)
  })
})
