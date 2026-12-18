import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import type { User } from '@bardash/shared'
import { LoginPage } from '@/features/auth/LoginPage'
import { currentUserQuery } from '@/lib/auth'

// ?error=no-access (not invited) or ?error=failed
const searchSchema = z.object({
  error: z.enum(['no-access', 'failed']).optional().catch(undefined),
})

export const Route = createFileRoute('/login')({
  validateSearch: searchSchema,
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.ensureQueryData(currentUserQuery).catch(() => null)

    if (user) throw redirect({ to: '/' })
  },
  component: LoginRoute,
})

function LoginRoute() {
  const { error } = Route.useSearch()
  const { queryClient } = Route.useRouteContext()
  const navigate = Route.useNavigate()

  function onLoggedIn(user: User) {
    queryClient.setQueryData(currentUserQuery.queryKey, { ...user, impersonating: false })
    void navigate({ to: '/' })
  }

  return <LoginPage error={error} onLoggedIn={onLoggedIn} />
}
