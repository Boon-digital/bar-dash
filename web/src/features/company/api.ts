import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Company } from '@bardash/shared'
import { apiFetch } from '@/lib/api'

export const companyQuery = queryOptions({
  queryKey: ['company'],
  queryFn: () => apiFetch<Company>('/api/company'),
})

export function useUpdateCompany() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: Company) => apiFetch<Company>('/api/company', { method: 'PUT', body: JSON.stringify(input) }),
    // The API sends back what it saved, so we don't have to ask for it again
    onSuccess: (saved) => queryClient.setQueryData(companyQuery.queryKey, saved),
  })
}
