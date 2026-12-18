import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { InviteUser, PasswordLink, UpdateUser, User } from '@bardash/shared'
import { apiFetch } from '@/lib/api'
import { currentUserQuery } from '@/lib/auth'

export const usersQuery = queryOptions({
  queryKey: ['users'],
  queryFn: async () => (await apiFetch<{ data: User[] }>('/api/users')).data,
})

// Also reloads who you are: the menu shows your name
function useRefreshUsers() {
  const queryClient = useQueryClient()

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: usersQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: currentUserQuery.queryKey }),
    ])
}

export function useInviteUser() {
  const onSuccess = useRefreshUsers()

  return useMutation({
    mutationFn: (input: InviteUser) => apiFetch<User>('/api/users', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess,
  })
}

export function useUpdateUser() {
  const onSuccess = useRefreshUsers()

  return useMutation({
    mutationFn: ({ id, ...input }: UpdateUser & { id: string }) =>
      apiFetch<User>(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess,
  })
}

export function useDeleteUser() {
  const refreshUsers = useRefreshUsers()

  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/api/users/${id}`, { method: 'DELETE' }),
    // void: don't wait, so the panel closes before "User not found" shows
    onSuccess: () => void refreshUsers(),
  })
}

export function useCreatePasswordLink() {
  return useMutation({
    mutationFn: (id: string) => apiFetch<PasswordLink>(`/api/users/${id}/password-link`, { method: 'POST' }),
  })
}
