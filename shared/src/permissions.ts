import { userRoles, type UserRole } from './user.ts'

// The code asks for a right, never a role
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

export const rolePermissions: Record<UserRole, readonly Permission[]> = {
  // Also rights added later
  developer: permissions,
  admin: ['roster.view', 'roster.manage', 'availability', 'users', 'company'],
  user: ['roster.view'],
}

export function can(role: UserRole, permission: Permission) {
  return rolePermissions[role].includes(permission)
}

// Developers are hidden for everyone else
export function visibleRoles(role: UserRole) {
  return userRoles.filter((other) => other !== 'developer' || can(role, 'developers'))
}

export function canBePlanned(role: UserRole) {
  return role !== 'developer'
}

// Not as another developer
export function canImpersonate(role: UserRole, targetRole: UserRole) {
  return can(role, 'impersonate') && !can(targetRole, 'impersonate')
}
