import { queryOptions } from '@tanstack/react-query'
import type { HoursOwner } from '@bardash/shared'
import { queryKeys } from '@/features/hours/api'
import { apiFetch } from '@/lib/api'

// Everyone who works at the bar, with their week and their exceptions
export const availabilityQuery = queryOptions({
  queryKey: [queryKeys.availability],
  queryFn: async () => (await apiFetch<{ data: HoursOwner[] }>('/api/availability')).data,
})
