import { CalendarCheck } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'

// An empty page for now: there is no table for availability in the database yet
export function AvailabilityPage() {
  return (
    <>
      <PageHeader title="Availability" />
      <EmptyState
        icon={CalendarCheck}
        title="No availability yet"
        description="When everyone can work will show up here."
      />
    </>
  )
}
