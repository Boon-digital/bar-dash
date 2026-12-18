import type { PasswordLinkOwner, PasswordLogin, SetPassword, User } from '@bardash/shared'
import { apiFetch } from '@/lib/api'

// No useMutation: a 401 here means a wrong password, not an expired session

export function loginWithPassword(input: PasswordLogin) {
  return apiFetch<User>('/api/auth/password/login', { method: 'POST', body: JSON.stringify(input) })
}

export function checkPasswordLink(token: string) {
  return apiFetch<PasswordLinkOwner>('/api/auth/password/check-link', {
    method: 'POST',
    body: JSON.stringify({ token }),
  })
}

export function setPassword(input: SetPassword) {
  return apiFetch<User>('/api/auth/password/set', { method: 'POST', body: JSON.stringify(input) })
}
