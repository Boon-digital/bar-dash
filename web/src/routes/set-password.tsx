import { createFileRoute, useLocation } from '@tanstack/react-router'
import type { User } from '@bardash/shared'
import { SetPasswordPage } from '@/features/auth/SetPasswordPage'
import { currentUserQuery } from '@/lib/auth'

// No login needed: the token is the proof
export const Route = createFileRoute('/set-password')({
  component: SetPasswordRoute,
})

function SetPasswordRoute() {
  const token = useLocation({ select: (location) => location.hash.replace(/^#/, '') })
  const { queryClient } = Route.useRouteContext()
  const navigate = Route.useNavigate()

  function onDone(user: User) {
    queryClient.setQueryData(currentUserQuery.queryKey, { ...user, impersonating: false })
    void navigate({ to: '/' })
  }

  return <SetPasswordPage token={token} onDone={onDone} />
}
