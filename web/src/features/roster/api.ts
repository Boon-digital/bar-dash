import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  DraftInput,
  EmailResult,
  HoursException,
  HoursOwner,
  PublishInput,
  Shift,
  ShiftInput,
} from '@bardash/shared'
import { queryKeys } from '@/features/hours/api'
import { apiFetch } from '@/lib/api'

// The shifts that start on these days. Both days count
export const shiftsQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: ['shifts', from, to],
    queryFn: async () => (await apiFetch<{ data: Shift[] }>(`/api/shifts?from=${from}&to=${to}`)).data,
  })

// Who you can plan, and when they can work, with the exceptions from this date on.
// The key starts the same as on the Availability page, so it is loaded again after a change there
export const peopleToPlanQuery = (from: string) =>
  queryOptions({
    queryKey: [queryKeys.availability, 'to-plan', from],
    queryFn: async () => (await apiFetch<{ data: HoursOwner[] }>(`/api/shifts/people?from=${from}`)).data,
  })

// The exceptions of the bar, from this date on
export const openingExceptionsQuery = (from: string) =>
  queryOptions({
    queryKey: [queryKeys.openingHours, 'exceptions', from],
    queryFn: async () =>
      (await apiFetch<{ data: HoursException[] }>(`/api/opening-hours/exceptions?from=${from}`)).data,
  })

// Loads all weeks again: a shift can move to another week
function useRefreshShifts() {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: ['shifts'] })
}

// Without an id it is a new one. emailTo: who gets an email about it (decisions 178, 179)
export function useSaveShift() {
  const onSuccess = useRefreshShifts()

  return useMutation({
    mutationFn: ({ id, ...input }: ShiftInput & { id?: string; emailTo: string[] }) =>
      apiFetch<Shift & EmailResult>(id ? `/api/shifts/${id}` : '/api/shifts', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess,
  })
}

// email: the person gets an email that the shift is cancelled. Only for a published one
export function useRemoveShift() {
  const onSuccess = useRefreshShifts()

  return useMutation({
    mutationFn: ({ id, email }: { id: string; email: boolean }) =>
      apiFetch<EmailResult>(`/api/shifts/${id}?email=${email}`, { method: 'DELETE' }),
    onSuccess,
  })
}

// All drafts of these days at once, e.g. the week you see (174)
export function usePublishShifts() {
  const onSuccess = useRefreshShifts()

  return useMutation({
    mutationFn: (input: PublishInput) =>
      apiFetch<{ published: number } & EmailResult>('/api/shifts/publish', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess,
  })
}

// Many drafts at once, for Copy last week. All are saved, or none
export function useAddDrafts() {
  const onSuccess = useRefreshShifts()

  return useMutation({
    mutationFn: (shifts: DraftInput[]) =>
      apiFetch<{ added: number }>('/api/shifts/drafts', { method: 'POST', body: JSON.stringify({ shifts }) }),
    onSuccess,
  })
}
