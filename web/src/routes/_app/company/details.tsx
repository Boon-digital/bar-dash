import { createFileRoute } from '@tanstack/react-router'
import { CompanyDetails } from '@/features/company/CompanyDetails'

export const Route = createFileRoute('/_app/company/details')({
  component: CompanyDetails,
})
