import type { UserRole } from './user.ts'

// Everything you can need a right for. The code always asks for a right, never for a role:
// then a new role only has to be added below, and the rest of the code stays the same
export const permissions = [
  'reservations',
  'roster.view',
  'roster.manage',
  'availability',
  'users',
  'impersonate',
] as const
export type Permission = (typeof permissions)[number]

// What each role may do. Forget a role, and TypeScript gives an error
export const rolePermissions: Record<UserRole, readonly Permission[]> = {
  admin: ['reservations', 'roster.view', 'roster.manage', 'availability', 'users', 'impersonate'],
  user: ['roster.view'],
}

// The API uses this to refuse a request, the web app to hide what you cannot use
export function can(role: UserRole, permission: Permission) {
  return rolePermissions[role].includes(permission)
}

// Logging in as someone else, to see the app like they do. Not as someone who may do this too (another admin)
export function canImpersonate(role: UserRole, targetRole: UserRole) {
  return can(role, 'impersonate') && !can(targetRole, 'impersonate')
}
