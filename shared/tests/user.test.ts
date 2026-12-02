import { describe, expect, it } from 'vitest'
import { inviteUserSchema } from '../src/user.ts'

describe('inviteUserSchema', () => {
  it('stores the email in lowercase without spaces', () => {
    const result = inviteUserSchema.parse({ email: '  Ruben@BarDash.test ', name: 'Ruben', role: 'admin' })

    expect(result.email).toBe('ruben@bardash.test')
  })

  it('rejects an invalid email address', () => {
    const result = inviteUserSchema.safeParse({ email: 'not-an-email', name: 'Ruben', role: 'user' })

    expect(result.success).toBe(false)
  })
})
