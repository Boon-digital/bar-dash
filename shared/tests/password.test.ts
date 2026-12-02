import { describe, expect, it } from 'vitest'
import { passwordSchema } from '../src/password.ts'

describe('passwordSchema', () => {
  it('asks for at least 12 characters, without other rules', () => {
    expect(passwordSchema.safeParse('short-pass').success).toBe(false)
    expect(passwordSchema.safeParse('twelve chars').success).toBe(true)
  })
})
