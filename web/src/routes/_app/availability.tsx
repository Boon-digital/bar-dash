import { createFileRoute } from '@tanstack/react-router'
import { AvailabilityPage } from '@/features/availability/AvailabilityPage'
import { requirePermission } from '@/lib/auth'

export const Route = createFileRoute('/_app/availability')({
  beforeLoad: ({ context }) => requirePermission(context.user, 'availability'),
  component: AvailabilityPage,
})
