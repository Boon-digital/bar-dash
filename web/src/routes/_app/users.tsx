import { Outlet, createFileRoute, useNavigate } from '@tanstack/react-router'
import { UsersPage } from '@/features/users/UsersPage'
import { requirePermission } from '@/lib/auth'

export const Route = createFileRoute('/_app/users')({
  beforeLoad: ({ context }) => requirePermission(context.user, 'users'),
  component: UsersRoute,
})

function UsersRoute() {
  const { user } = Route.useRouteContext()
  const navigate = useNavigate({ from: Route.fullPath })

  return (
    <>
      <UsersPage
        currentUser={user}
        onOpen={(id) => void navigate({ to: '/users/$userId', params: { userId: id }, resetScroll: false })}
      />
      <Outlet />
    </>
  )
}
