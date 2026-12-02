import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { InviteUser, PasswordLink, UpdateUser, User } from '@bardash/shared'
import { apiFetch } from '@/lib/api'

export const usersQuery = queryOptions({
  queryKey: ['users'],
  queryFn: async () => (await apiFetch<{ data: User[] }>('/api/users')).data,
})

// After every change we reload the list, so the table always shows what is in the database
function useRefreshUsers() {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: usersQuery.queryKey })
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
  const onSuccess = useRefreshUsers()

  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/api/users/${id}`, { method: 'DELETE' }),
    onSuccess,
  })
}

export function useCreatePasswordLink() {
  return useMutation({
    mutationFn: (id: string) => apiFetch<PasswordLink>(`/api/users/${id}/password-link`, { method: 'POST' }),
  })
}
