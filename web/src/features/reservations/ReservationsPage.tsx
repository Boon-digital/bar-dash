import { CalendarDays } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/states/EmptyState'

// An empty page for now: there is no reservations table in the database yet
export function ReservationsPage() {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader title={t('menu.reservations')} />
      <EmptyState
        icon={CalendarDays}
        title={t('reservations.emptyTitle')}
        description={t('reservations.emptyDescription')}
      />
    </>
  )
}
