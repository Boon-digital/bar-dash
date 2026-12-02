import { CalendarClock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'

// An empty page for now: there is no table for shifts in the database yet
export function RosterPage() {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader title={t('menu.roster')} />
      <EmptyState icon={CalendarClock} title={t('roster.emptyTitle')} description={t('roster.emptyDescription')} />
    </>
  )
}
