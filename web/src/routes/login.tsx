import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import type { User } from '@bardash/shared'
import { LoginPage } from '@/features/auth/LoginPage'
import { currentUserQuery } from '@/lib/auth'

// The API sends you here with ?error=no-access (not invited) or ?error=failed (login went wrong)
const searchSchema = z.object({
  error: z.enum(['no-access', 'failed']).optional().catch(undefined),
})

export const Route = createFileRoute('/login')({
  validateSearch: searchSchema,
  beforeLoad: async ({ context }) => {
    // Already logged in? Then there is nothing to do here
    const user = await context.queryClient.ensureQueryData(currentUserQuery).catch(() => null)

    if (user) throw redirect({ to: '/' })
  },
  component: LoginRoute,
})

function LoginRoute() {
  const { error } = Route.useSearch()
  const { queryClient } = Route.useRouteContext()
  const navigate = Route.useNavigate()

  // Logged in with a password: remember who you are, then go to the app
  function onLoggedIn(user: User) {
    queryClient.setQueryData(currentUserQuery.queryKey, { ...user, impersonating: false })
    void navigate({ to: '/' })
  }

  return <LoginPage error={error} onLoggedIn={onLoggedIn} />
}
