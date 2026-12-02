import { createFileRoute } from '@tanstack/react-router'
import { RosterPage } from '@/features/roster/RosterPage'
import { requirePermission } from '@/lib/auth'

export const Route = createFileRoute('/_app/roster')({
  beforeLoad: ({ context }) => requirePermission(context.user, 'roster.view'),
  component: RosterPage,
})
