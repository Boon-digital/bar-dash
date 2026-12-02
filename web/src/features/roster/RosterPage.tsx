import { CalendarClock } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'

// An empty page for now: there is no table for shifts in the database yet
export function RosterPage() {
  return (
    <>
      <PageHeader title="Roster" />
      <EmptyState icon={CalendarClock} title="No shifts yet" description="The roster will show up here." />
    </>
  )
}
