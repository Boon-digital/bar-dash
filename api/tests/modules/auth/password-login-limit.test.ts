import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createUser, resetDatabase } from '../../helpers.ts'
import { createApp } from '../../../src/app.ts'
import { hashPassword } from '../../../src/modules/auth/password.service.ts'

// A separate file, because the limit remembers attempts for 15 minutes and would get in the way of other tests
const app = createApp()

beforeEach(resetDatabase)

describe('password login limit', () => {
  it('stops after 10 failed attempts, even with the right password', async () => {
    await createUser({ email: 'anna@bardash.test', passwordHash: await hashPassword('correct horse battery') })
    const login = (password: string) =>
      request(app).post('/api/auth/password/login').send({ email: 'anna@bardash.test', password })

    for (let i = 0; i < 10; i++) expect((await login('wrong password')).status).toBe(401)
    const blocked = await login('correct horse battery')

    expect(blocked.status).toBe(429)
    expect(blocked.body.error.code).toBe('TOO_MANY_REQUESTS')
  })
})
