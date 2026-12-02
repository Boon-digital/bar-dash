import { queryOptions } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { can, type CurrentUser, type Impersonate, type Permission, type User } from '@bardash/shared'
import { apiFetch } from './api'

// Who is logged in? Fetched once per visit. Routes check it before they open (see routes/_app.tsx)
export const currentUserQuery = queryOptions({
  queryKey: ['auth', 'me'],
  queryFn: () => apiFetch<CurrentUser>('/api/auth/me'),
  staleTime: Infinity,
  retry: false,
})

// For the beforeLoad of a page: without this right you go to the start page instead.
// The API also refuses you; this only keeps you away from a page that would not work
export function requirePermission(user: User, permission: Permission) {
  if (!can(user.role, permission)) throw redirect({ to: '/' })
}

export async function logout() {
  await apiFetch('/api/auth/logout', { method: 'POST' })
  // A full page load throws away everything the app remembered about this user
  window.location.assign('/login')
}

// Log in as someone else, and back. Also with a full page load, so nothing of the other person stays behind
export async function startImpersonating(userId: string) {
  const input: Impersonate = { userId }
  await apiFetch('/api/auth/impersonate', { method: 'POST', body: JSON.stringify(input) })
  window.location.assign('/')
}

export async function stopImpersonating() {
  await apiFetch('/api/auth/impersonate', { method: 'DELETE' })
  window.location.assign('/users')
}
