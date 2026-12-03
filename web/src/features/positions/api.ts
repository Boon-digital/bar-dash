import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Position, PositionInput } from '@bardash/shared'
import { apiFetch } from '@/lib/api'

export const positionsQuery = queryOptions({
  queryKey: ['positions'],
  queryFn: async () => (await apiFetch<{ data: Position[] }>('/api/positions')).data,
})

// After every change we reload the list, so it always shows what is in the database, in the right order
function useRefreshPositions() {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: positionsQuery.queryKey })
}

// Without an id it is a new one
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
