import { CalendarDays } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'

// An empty page for now: there is no reservations table in the database yet
export function ReservationsPage() {
  return (
    <>
      <PageHeader title="Reservations" />
      <EmptyState icon={CalendarDays} title="No reservations yet" description="Reservations will show up here." />
    </>
  )
}
