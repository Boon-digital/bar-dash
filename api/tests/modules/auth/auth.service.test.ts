import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import { users } from '@bardash/shared'
import { createUser, resetDatabase } from '../../helpers.ts'
import { db } from '../../../src/db/index.ts'
import { findInvitedUser } from '../../../src/modules/auth/auth.service.ts'

beforeEach(resetDatabase)

describe('findInvitedUser', () => {
  it('returns null for an email that was not invited', async () => {
    expect(await findInvitedUser('stranger@example.com', 'google')).toBeNull()
  })

  it('finds an invited user regardless of capital letters', async () => {
    const user = await createUser({ email: 'ruben@bardash.test' })

    const found = await findInvitedUser('Ruben@BarDash.test', 'google')

    expect(found?.id).toBe(user.id)
  })

  it('remembers the provider that was used last', async () => {
    await createUser({ email: 'ruben@bardash.test' })

    const found = await findInvitedUser('ruben@bardash.test', 'microsoft')

    expect(found?.lastProvider).toBe('microsoft')
  })

  it('returns null for a deleted user', async () => {
    const user = await createUser({ email: 'ruben@bardash.test' })
    await db
      .update(users)
      .set({ deletedAt: new Date() })
      .where(eq(users.id, user.id))

    expect(await findInvitedUser('ruben@bardash.test', 'google')).toBeNull()
  })

  it('returns null when the provider gives no email', async () => {
    expect(await findInvitedUser(undefined, 'google')).toBeNull()
  })
})
