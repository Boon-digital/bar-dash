import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { HoursDay, HoursException, HoursExceptionInput } from '@bardash/shared'
import { apiFetch } from '@/lib/api'
import type { HoursKind } from './hours'

function baseUrl(kind: HoursKind, ownerId: string) {
  return kind === 'openingHours' ? '/api/opening-hours' : `/api/availability/${ownerId}`
}

export const queryKeys: Record<HoursKind, string> = {
  openingHours: 'opening-hours',
  availability: 'availability',
}

function useRefresh(kind: HoursKind) {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: [queryKeys[kind]] })
}

export function useSaveWeek(kind: HoursKind) {
  const onSuccess = useRefresh(kind)

  return useMutation({
    mutationFn: ({ ownerId, week }: { ownerId: string; week: HoursDay[] }) =>
      apiFetch<{ data: HoursDay[] }>(`${baseUrl(kind, ownerId)}/week`, { method: 'PUT', body: JSON.stringify(week) }),
    onSuccess,
  })
}

export function useSaveException(kind: HoursKind) {
  const onSuccess = useRefresh(kind)

  return useMutation({
    mutationFn: ({ ownerId, id, ...input }: HoursExceptionInput & { ownerId: string; id?: string }) =>
      apiFetch<HoursException>(`${baseUrl(kind, ownerId)}/exceptions${id ? `/${id}` : ''}`, {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess,
  })
}

export function useRemoveException(kind: HoursKind) {
  const onSuccess = useRefresh(kind)

  return useMutation({
    mutationFn: ({ ownerId, id }: { ownerId: string; id: string }) =>
      apiFetch<void>(`${baseUrl(kind, ownerId)}/exceptions/${id}`, { method: 'DELETE' }),
    onSuccess,
  })
}
