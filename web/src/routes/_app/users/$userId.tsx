import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { UserPanel } from '@/features/users/UserPanel'

export const Route = createFileRoute('/_app/users/$userId')({
  component: UserRoute,
})

function UserRoute() {
  const { user } = Route.useRouteContext()
  const { userId } = Route.useParams()
  const navigate = useNavigate({ from: Route.fullPath })

  return (
    <UserPanel id={userId} currentUser={user} onClose={() => void navigate({ to: '/users', resetScroll: false })} />
  )
}
