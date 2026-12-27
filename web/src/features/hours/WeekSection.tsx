import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import type { HoursOwner } from '@bardash/shared'
import { Section } from '@/components/layout/Section'
import { weekQuery } from '@/features/opening-hours/api'
import { PersonName } from '@/features/users/PersonName'
import { formatWeekday } from '@/lib/format'
import { hasNames, normalHours, weekdays, type HoursKind } from './hours'
import { useHoursText } from './hours-text'
import { WeekDialog } from './WeekDialog'

interface Props {
  kind: HoursKind
  owners: HoursOwner[]
}

// Looks like the week of the roster. With little room, the days wrap below the name
export function WeekSection({ kind, owners }: Props) {
  const { t } = useTranslation()
  const withNames = hasNames(kind)

  return (
    <Section title={t(`${kind}.title`)}>
      <div className="@min-[44rem]:overflow-hidden @min-[44rem]:rounded-lg @min-[44rem]:border">
        {/* aria-hidden: a screen reader already hears the name and day at every button */}
        <div aria-hidden className="flex bg-sidebar leading-tight font-medium @min-[44rem]:border-b">
          {withNames && (
            // w-48: as wide as the names in the roster
            <div className="hidden w-48 shrink-0 border-r px-3 py-2 @4xl:block">
              <div className="leading-5">{t('roster.people', { count: owners.length })}</div>
              <div className="truncate text-xs font-normal text-muted-foreground">{t('roster.openingHours')}</div>
            </div>
          )}
          <div className="@container min-w-0 flex-1">
            <div className="hidden grid-cols-7 @min-[44rem]:grid">
              {weekdays.map((dayOfWeek) => (
                <div key={dayOfWeek} className="min-w-0 px-3 py-2 not-first:border-l">
                  <div className="leading-5">{formatWeekday(dayOfWeek, 'short')}</div>
                  {withNames && <OpeningTimes dayOfWeek={dayOfWeek} />}
                </div>
              ))}
            </div>
          </div>
        </div>
        <ul className="divide-y">
          {owners.map((owner) => (
            <li key={owner.id} className="py-1 @min-[44rem]:py-0 @4xl:flex">
              {withNames && (
                <PersonName
                  name={owner.name}
                  className="py-1 @min-[44rem]:px-3 @4xl:w-48 @4xl:shrink-0 @4xl:border-r"
                />
              )}
              {/* Own @container: the days size to the room next to the name */}
              <div className="@container min-w-0 flex-1">
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-3 @min-[44rem]:grid-cols-7 @min-[44rem]:gap-x-0">
                  {weekdays.map((dayOfWeek) => (
                    <li
                      key={dayOfWeek}
                      className="flex min-w-0 items-center gap-2 py-1 @min-[44rem]:px-1 @min-[44rem]:not-first:border-l"
                    >
                      <span aria-hidden className="w-7 shrink-0 text-muted-foreground @min-[44rem]:hidden">
                        {formatWeekday(dayOfWeek, 'short')}
                      </span>
                      <WeekDialog kind={kind} owner={owner} dayOfWeek={dayOfWeek} />
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  )
}

// Extra information, so it stays empty while loading or when that fails
function OpeningTimes({ dayOfWeek }: { dayOfWeek: number }) {
  const week = useQuery(weekQuery)
  const openingText = useHoursText('openingHours')

  return (
    <div className="h-4 truncate text-xs font-normal text-muted-foreground">
      {week.data && openingText(normalHours(week.data, dayOfWeek))}
    </div>
  )
}
