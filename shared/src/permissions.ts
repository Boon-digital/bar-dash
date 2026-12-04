import { userRoles, type UserRole } from './user.ts'

// Everything you can need a right for. The code always asks for a right, never for a role:
// then a new role only has to be added below, and the rest of the code stays the same
export const permissions = [
  'roster.view',
  'roster.manage',
  'availability',
  'users',
  'company',
  'impersonate',
  'developers',
] as const
export type Permission = (typeof permissions)[number]

// What each role may do. Forget a role, and TypeScript gives an error
export const rolePermissions: Record<UserRole, readonly Permission[]> = {
  // Everything, also the rights we add later
  developer: permissions,
  admin: ['roster.view', 'roster.manage', 'availability', 'users', 'company'],
  user: ['roster.view'],
}

// The API uses this to refuse a request, the web app to hide what you cannot use
export function can(role: UserRole, permission: Permission) {
  return rolePermissions[role].includes(permission)
}

// The roles you may see and give to people. Developers are hidden: for everyone else they do not exist
export function visibleRoles(role: UserRole) {
  return userRoles.filter((other) => other !== 'developer' || can(role, 'developers'))
}

// Who can have a shift: everyone, except developers. They are hidden, and the roster is for the whole team
export function canBePlanned(role: UserRole) {
  return role !== 'developer'
}

// Logging in as someone else, to see the app like they do. Not as someone who may do this too (another developer)
export function canImpersonate(role: UserRole, targetRole: UserRole) {
  return can(role, 'impersonate') && !can(targetRole, 'impersonate')
}
