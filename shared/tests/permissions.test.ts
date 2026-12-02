import { describe, expect, it } from 'vitest'
import { can, permissions } from '../src/permissions.ts'
import { userRoles } from '../src/user.ts'

describe('can', () => {
  it('lets an admin do everything', () => {
    expect(permissions.filter((permission) => !can('admin', permission))).toEqual([])
  })

  it('only lets a user see the roster, not manage it', () => {
    expect(permissions.filter((permission) => can('user', permission))).toEqual(['roster.view'])
  })

  // The start page is Reservations or else Roster (web/src/routes/_app/index.tsx). Without both you have no page to land on
  it('gives every role a start page', () => {
    for (const role of userRoles) expect(can(role, 'reservations') || can(role, 'roster.view')).toBe(true)
  })
})
