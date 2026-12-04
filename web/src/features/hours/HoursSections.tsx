import type { UseQueryResult } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import type { HoursOwner } from '@bardash/shared'
import { Section } from '@/components/layout/Section'
import { ErrorState } from '@/components/states/ErrorState'
import { Skeleton } from '@/components/ui/skeleton'
import { ExceptionsSection } from './ExceptionsSection'
import type { HoursKind } from './hours'
import { WeekSection } from './WeekSection'

interface Props {
  kind: HoursKind
  // One row for each of them: only the bar, or everyone who works there. Empty while it is loading
  owners?: HoursOwner[]
  // The date of today at the bar
  today?: string
  // What the page loads, to show it when something goes wrong
  queries: UseQueryResult[]
}

// The normal week and the exceptions. For the opening hours and for the availability, so they look and work the same
export function HoursSections({ kind, owners, today, queries }: Props) {
  const { t } = useTranslation()
  const failed = queries.find((query) => query.isError)

  if (failed) {
    return (
      <Section title={t(`${kind}.title`)}>
        <div className="py-4">
          <ErrorState title={t(`${kind}.loadFailed`)} error={failed.error} onRetry={() => void failed.refetch()} />
        </div>
      </Section>
    )
  }

  if (!owners || !today) {
    return (
      <Section title={t(`${kind}.title`)}>
        <Skeleton className="my-4 h-12" aria-busy="true" aria-label={t(`${kind}.loading`)} />
      </Section>
    )
  }

  return (
    // One group: they belong together, because an exception replaces the hours of the normal week
    <div className="flex flex-col gap-6">
      <WeekSection kind={kind} owners={owners} />
      <ExceptionsSection kind={kind} owners={owners} today={today} />
    </div>
  )
}
