import { queryOptions } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { can, type CurrentUser, type Impersonate, type Permission, type User } from '@bardash/shared'
import { apiFetch } from './api'

export const currentUserQuery = queryOptions({
  queryKey: ['auth', 'me'],
  queryFn: () => apiFetch<CurrentUser>('/api/auth/me'),
  staleTime: Infinity,
  retry: false,
})

export function requirePermission(user: User, permission: Permission) {
  if (!can(user.role, permission)) throw redirect({ to: '/' })
}

export async function logout() {
  await apiFetch('/api/auth/logout', { method: 'POST' })
  // A full page load clears everything of this user
  window.location.assign('/login')
}

export async function startImpersonating(userId: string) {
  const input: Impersonate = { userId }
  await apiFetch('/api/auth/impersonate', { method: 'POST', body: JSON.stringify(input) })
  window.location.assign('/')
}

export async function stopImpersonating() {
  await apiFetch('/api/auth/impersonate', { method: 'DELETE' })
  window.location.assign('/users')
}
