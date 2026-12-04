import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { HoursOwner } from '@bardash/shared'
import { Section } from '@/components/layout/Section'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ExceptionDialog } from './ExceptionDialog'
import { exceptionHours, hasNames, type HoursKind } from './hours'
import { formatDates, useReasonText } from './hours-text'
import { HoursButton } from './HoursButton'

interface Props {
  kind: HoursKind
  owners: HoursOwner[]
  today: string
}

// The date, the hours and the reason. The name with the space next to it is as wide as in WeekSection, so they are in line
const columns = '@xl:grid-cols-[11.5rem_7.25rem_minmax(0,1fr)]'
const columnsWithName = '@xl:grid-cols-[8.5rem_11.5rem_7.25rem_minmax(0,1fr)]'

// The dates with other hours than in the normal week. Click the hours to change or remove one
export function ExceptionsSection({ kind, owners, today }: Props) {
  const { t } = useTranslation()
  const reasonText = useReasonText()
  const withNames = hasNames(kind)
  const row = cn('gap-x-4', withNames ? columnsWithName : columns)
  // Everyone together, the first date on top
  const rows = owners
    .flatMap((owner) => owner.exceptions.map((exception) => ({ owner, exception, dates: formatDates(exception) })))
    .sort((a, b) => a.exception.startDate.localeCompare(b.exception.startDate))

  return (
    <Section
      title={t('exceptions.title')}
      action={
        <ExceptionDialog
          kind={kind}
          owners={owners}
          today={today}
          trigger={
            <Button size="sm" aria-label={t('exceptions.add.title')}>
              <Plus />
              {t('exceptions.add.button')}
            </Button>
          }
        />
      }
      columns={
        rows.length > 0 && (
          <div aria-hidden className={cn('hidden pb-2 text-muted-foreground @xl:grid', row)}>
            {withNames && <span>{t(`${kind}.owner`)}</span>}
            <span>{t('exceptions.date')}</span>
            <span>{t('exceptions.hours')}</span>
            <span>{t('exceptions.reason')}</span>
          </div>
        )
      }
    >
      {rows.length === 0 ? (
        <p className="py-4 text-muted-foreground">{t(`${kind}.noExceptions`)}</p>
      ) : (
        <ul className="divide-y">
          {rows.map(({ owner, exception, dates }) => (
            // On a phone: the name, the date and the reason below each other, with the hours on the right
            <li
              key={exception.id}
              className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-center py-2 @xl:py-0', row)}
            >
              {withNames && <span className="min-w-0 font-medium break-words">{owner.name}</span>}
              <span
                className={cn('col-start-1 @xl:col-start-auto', withNames ? 'text-muted-foreground' : 'font-medium')}
              >
                {dates}
              </span>
              <span
                className={cn(
                  'col-start-2 row-start-1 @xl:col-start-auto @xl:row-span-1 @xl:row-start-auto @xl:py-2',
                  withNames && 'row-span-2',
                )}
              >
                <ExceptionDialog
                  kind={kind}
                  owners={[owner]}
                  exception={exception}
                  today={today}
                  trigger={
                    <HoursButton kind={kind} label={`${owner.name}, ${dates}`} hours={exceptionHours(exception)} />
                  }
                />
              </span>
              {exception.reason && (
                <span className="col-span-full min-w-0 break-words @xl:col-span-1">{reasonText(exception.reason)}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
