import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { HoursException, HoursOwner, Shift, ShiftInput, WeekStatus } from '@bardash/shared'
import { queryKeys } from '@/features/hours/api'
import { apiFetch } from '@/lib/api'

export const shiftsQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: ['shifts', from, to],
    queryFn: async () => (await apiFetch<{ data: Shift[] }>(`/api/shifts?from=${from}&to=${to}`)).data,
  })

// Key starts with "shifts", so it reloads after every change of a shift
export const weekStatusQuery = (monday: string) =>
  queryOptions({
    queryKey: ['shifts', 'week', monday],
    queryFn: () => apiFetch<WeekStatus>(`/api/shifts/week?day=${monday}`),
  })

// Same key start as the Availability page, so it reloads after a change there
export const peopleToPlanQuery = (from: string) =>
  queryOptions({
    queryKey: [queryKeys.availability, 'to-plan', from],
    queryFn: async () => (await apiFetch<{ data: HoursOwner[] }>(`/api/shifts/people?from=${from}`)).data,
  })

export const openingExceptionsQuery = (from: string) =>
  queryOptions({
    queryKey: [queryKeys.openingHours, 'exceptions', from],
    queryFn: async () =>
      (await apiFetch<{ data: HoursException[] }>(`/api/opening-hours/exceptions?from=${from}`)).data,
  })

// Reloads all weeks: a shift can move to another week
function useRefreshShifts() {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: ['shifts'] })
}

export function useSaveShift() {
  const onSuccess = useRefreshShifts()

  return useMutation({
    mutationFn: ({ id, ...input }: ShiftInput & { id?: string }) =>
      apiFetch<Shift>(id ? `/api/shifts/${id}` : '/api/shifts', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess,
  })
}

export function useRemoveShift() {
  const onSuccess = useRefreshShifts()

  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/api/shifts/${id}`, { method: 'DELETE' }),
    onSuccess,
  })
}

export function usePublishWeek() {
  const onSuccess = useRefreshShifts()

  return useMutation({
    mutationFn: (monday: string) =>
      apiFetch<void>('/api/shifts/publish', { method: 'POST', body: JSON.stringify({ day: monday }) }),
    onSuccess,
  })
}

export function useSendUpdates() {
  const onSuccess = useRefreshShifts()

  return useMutation({
    mutationFn: (monday: string) =>
      apiFetch<{ sent: number }>('/api/shifts/updates', { method: 'POST', body: JSON.stringify({ day: monday }) }),
    onSuccess,
  })
}

export function useAddShifts() {
  const onSuccess = useRefreshShifts()

  return useMutation({
    mutationFn: (shifts: ShiftInput[]) =>
      apiFetch<{ added: number }>('/api/shifts/batch', { method: 'POST', body: JSON.stringify({ shifts }) }),
    onSuccess,
  })
}
