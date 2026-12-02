import { CalendarCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'

// An empty page for now: there is no table for availability in the database yet
export function AvailabilityPage() {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader title={t('menu.availability')} />
      <EmptyState
        icon={CalendarCheck}
        title={t('availability.emptyTitle')}
        description={t('availability.emptyDescription')}
      />
    </>
  )
}
