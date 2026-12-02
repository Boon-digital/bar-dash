import { describe, expect, it } from 'vitest'
import { apiErrorResponseSchema } from '../src/api-error.ts'

describe('apiErrorResponseSchema', () => {
  it('accepts an error in the standard format', () => {
    const body = { error: { code: 'NOT_FOUND', message: 'Contact not found' } }
    expect(apiErrorResponseSchema.parse(body)).toEqual(body)
  })

  it('rejects an unknown error code', () => {
    const body = { error: { code: 'OOPS', message: 'Something' } }
    expect(apiErrorResponseSchema.safeParse(body).success).toBe(false)
  })
})
