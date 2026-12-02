import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { createApp } from '../../src/app.ts'
import { AppError, errorHandler } from '../../src/lib/errors.ts'

// A tiny app with one route that throws the given error
function appThatThrows(error: unknown) {
  const app = express()
  app.get('/boom', () => {
    throw error
  })
  app.use(errorHandler)

  return app
}

describe('errorHandler', () => {
  it('uses the status and code of an AppError', async () => {
    const res = await request(appThatThrows(new AppError('CONFLICT', 'Changed by someone else'))).get('/boom')

    expect(res.status).toBe(409)
    expect(res.body).toEqual({ error: { code: 'CONFLICT', message: 'Changed by someone else' } })
  })

  it('turns a zod error into a 400 with the details', async () => {
    const result = z.object({ name: z.string() }).safeParse({})

    const res = await request(appThatThrows(result.error)).get('/boom')

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
    expect(res.body.error.details[0].path).toEqual(['name'])
  })

  it('hides the message of an unexpected error', async () => {
    const res = await request(appThatThrows(new Error('password=secret'))).get('/boom')

    expect(res.status).toBe(500)
    expect(res.body).toEqual({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } })
  })

  it('returns 404 in the standard format for an unknown API route', async () => {
    const res = await request(createApp()).get('/api/does-not-exist')

    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })
})
