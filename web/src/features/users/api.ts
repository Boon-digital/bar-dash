import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { InviteUser, PasswordLink, UpdateUser, User } from '@bardash/shared'
import { apiFetch } from '@/lib/api'
import { currentUserQuery } from '@/lib/auth'

export const usersQuery = queryOptions({
  queryKey: ['users'],
  queryFn: async () => (await apiFetch<{ data: User[] }>('/api/users')).data,
})

// After every change we reload the list, so the table always shows what is in the database.
// And who you are yourself: if you changed your own name, the menu shows the new one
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
    // void: don't wait for the new list. Then the panel closes first, instead of saying "User not found" for a moment
    onSuccess: () => void refreshUsers(),
  })
}

export function useCreatePasswordLink() {
  return useMutation({
    mutationFn: (id: string) => apiFetch<PasswordLink>(`/api/users/${id}/password-link`, { method: 'POST' }),
  })
}
