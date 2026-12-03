import { Outlet, createFileRoute, useLocation, useNavigate } from '@tanstack/react-router'
import { CompanyLayout } from '@/features/company/CompanyLayout'
import { requirePermission } from '@/lib/auth'

// The title and the tabs. The open tab is a page of its own in routes/_app/company/ (the <Outlet />)
export const Route = createFileRoute('/_app/company')({
  beforeLoad: ({ context }) => requirePermission(context.user, 'company'),
  component: CompanyRoute,
})

function CompanyRoute() {
  const openTab = useLocation({ select: (location) => location.pathname })
  const navigate = useNavigate()

  return (
    <CompanyLayout openTab={openTab} onOpenTab={(to) => void navigate({ to })}>
      <Outlet />
    </CompanyLayout>
  )
}
