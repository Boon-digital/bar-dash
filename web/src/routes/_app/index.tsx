import { createFileRoute, redirect } from '@tanstack/react-router'
import { can } from '@bardash/shared'

// The start page: Reservations, or Roster for people who cannot see the reservations
export const Route = createFileRoute('/_app/')({
  beforeLoad: ({ context }) => {
    throw redirect({ to: can(context.user.role, 'reservations') ? '/reservations' : '/roster' })
  },
})
