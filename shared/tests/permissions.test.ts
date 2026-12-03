import { describe, expect, it } from 'vitest'
import { can, canImpersonate, permissions, visibleRoles } from '../src/permissions.ts'
import { userRoles } from '../src/user.ts'

describe('can', () => {
  it('lets a developer do everything', () => {
    expect(permissions.filter((permission) => !can('developer', permission))).toEqual([])
  })

  it('lets an admin do everything, except log in as someone else and see developers', () => {
    expect(permissions.filter((permission) => !can('admin', permission))).toEqual(['impersonate', 'developers'])
  })

  it('only lets a user see the roster, not manage it', () => {
    expect(permissions.filter((permission) => can('user', permission))).toEqual(['roster.view'])
  })

  // The start page is the roster (web/src/routes/_app/index.tsx). Without this right you have no page to land on
  it('gives every role a start page', () => {
    for (const role of userRoles) expect(can(role, 'roster.view')).toBe(true)
  })
})

describe('visibleRoles', () => {
  it('only shows developers to a developer', () => {
    expect(visibleRoles('developer')).toEqual(['developer', 'admin', 'user'])
    expect(visibleRoles('admin')).toEqual(['admin', 'user'])
    expect(visibleRoles('user')).toEqual(['admin', 'user'])
  })
})

describe('canImpersonate', () => {
  it('lets a developer log in as anyone, but not as another developer', () => {
    expect(canImpersonate('developer', 'user')).toBe(true)
    expect(canImpersonate('developer', 'admin')).toBe(true)
    expect(canImpersonate('developer', 'developer')).toBe(false)
  })

  it('does not let an admin or a user log in as anyone', () => {
    for (const role of userRoles) {
      expect(canImpersonate('admin', role)).toBe(false)
      expect(canImpersonate('user', role)).toBe(false)
    }
  })
})
