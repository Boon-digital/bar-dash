import { createFileRoute, useLocation } from '@tanstack/react-router'
import type { User } from '@bardash/shared'
import { SetPasswordPage } from '@/features/auth/SetPasswordPage'
import { currentUserQuery } from '@/lib/auth'

// The admin sends a link like /set-password#<token>. No login needed: the token is the proof
export const Route = createFileRoute('/set-password')({
  component: SetPasswordRoute,
})

function SetPasswordRoute() {
  // The token is after the #, so it never reaches a server log
  const token = useLocation({ select: (location) => location.hash.replace(/^#/, '') })
  const { queryClient } = Route.useRouteContext()
  const navigate = Route.useNavigate()

  // Choosing a password also logged you in
  function onDone(user: User) {
    queryClient.setQueryData(currentUserQuery.queryKey, { ...user, impersonating: false })
    void navigate({ to: '/' })
  }

  return <SetPasswordPage token={token} onDone={onDone} />
}
