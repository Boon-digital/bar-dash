import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UpdateMe, User } from '@bardash/shared'
import { apiFetch } from '@/lib/api'
import { currentUserQuery } from '@/lib/auth'
import { applyLanguage } from '@/lib/i18n'

export function useUpdateMe() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateMe) => apiFetch<User>('/api/auth/me', { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess: async (user) => {
      queryClient.setQueryData(currentUserQuery.queryKey, (me) => me && { ...me, ...user })
      await applyLanguage(user.language)
    },
  })
}
