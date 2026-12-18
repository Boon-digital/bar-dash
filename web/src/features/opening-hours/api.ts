import { queryOptions } from '@tanstack/react-query'
import type { HoursDay, HoursException } from '@bardash/shared'
import { queryKeys } from '@/features/hours/api'
import { apiFetch } from '@/lib/api'

export const weekQuery = queryOptions({
  queryKey: [queryKeys.openingHours, 'week'],
  queryFn: async () => (await apiFetch<{ data: HoursDay[] }>('/api/opening-hours/week')).data,
})

export const exceptionsQuery = queryOptions({
  queryKey: [queryKeys.openingHours, 'exceptions'],
  queryFn: async () => (await apiFetch<{ data: HoursException[] }>('/api/opening-hours/exceptions')).data,
})
