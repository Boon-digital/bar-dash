import { createFileRoute } from '@tanstack/react-router'
import { CompanyPage } from '@/features/company/CompanyPage'
import { requirePermission } from '@/lib/auth'

export const Route = createFileRoute('/_app/company')({
  beforeLoad: ({ context }) => requirePermission(context.user, 'company'),
  component: CompanyPage,
})
