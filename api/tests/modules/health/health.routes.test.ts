import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { createApp } from '../../../src/app.ts'
import { db } from '../../../src/db/index.ts'

describe('GET /api/health', () => {
  it('returns ok when the database is reachable', async () => {
    const res = await request(createApp()).get('/api/health')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true })
  })

  it('returns 503 when the database is not reachable', async () => {
    vi.spyOn(db, 'execute').mockRejectedValueOnce(new Error('connection refused'))

    const res = await request(createApp()).get('/api/health')

    expect(res.status).toBe(503)
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE')
  })
})
