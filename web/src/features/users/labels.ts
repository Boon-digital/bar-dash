import { userRoles, type AuthProvider, type UserRole } from '@bardash/shared'

// Record<UserRole, …>: add a role to the database and forget it here, and TypeScript gives an error
export const roleLabels: Record<UserRole, string> = {
  admin: 'Admin',
  user: 'User',
}

export const roleOptions = userRoles.map((role) => ({ value: role, label: roleLabels[role] }))

export const providerLabels: Record<AuthProvider, string> = {
  google: 'Google',
  microsoft: 'Microsoft',
  password: 'Password',
}
