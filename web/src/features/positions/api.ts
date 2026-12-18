import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Position, PositionInput } from '@bardash/shared'
import { apiFetch } from '@/lib/api'

export const positionsQuery = queryOptions({
  queryKey: ['positions'],
  queryFn: async () => (await apiFetch<{ data: Position[] }>('/api/positions')).data,
})

function useRefreshPositions() {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: positionsQuery.queryKey })
}

export function useSavePosition() {
  const onSuccess = useRefreshPositions()

  return useMutation({
    mutationFn: ({ id, ...input }: PositionInput & { id?: string }) =>
      apiFetch<Position>(id ? `/api/positions/${id}` : '/api/positions', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess,
  })
}

export function useRemovePosition() {
  const onSuccess = useRefreshPositions()

  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/api/positions/${id}`, { method: 'DELETE' }),
    onSuccess,
  })
}
