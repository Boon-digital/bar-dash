import { createFileRoute } from '@tanstack/react-router'
import { ReservationsPage } from '@/features/reservations/ReservationsPage'
import { requirePermission } from '@/lib/auth'

export const Route = createFileRoute('/_app/reservations')({
  beforeLoad: ({ context }) => requirePermission(context.user, 'reservations'),
  component: ReservationsPage,
})
