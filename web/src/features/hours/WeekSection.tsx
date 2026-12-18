import { useTranslation } from 'react-i18next'
import type { HoursOwner } from '@bardash/shared'
import { Section } from '@/components/layout/Section'
import { PersonName } from '@/features/users/PersonName'
import { formatWeekday } from '@/lib/format'
import { hasNames, weekdays, type HoursKind } from './hours'
import { WeekDayDialog } from './WeekDayDialog'

interface Props {
  kind: HoursKind
  owners: HoursOwner[]
}

export function WeekSection({ kind, owners }: Props) {
  const { t } = useTranslation()

  return (
    <Section title={t(`${kind}.title`)}>
      {/* aria-hidden: a screen reader already hears the name and day at every button */}
      <div aria-hidden className="flex rounded-lg bg-sidebar px-2 font-medium">
        {/* 192px: as wide as the names in the roster */}
        {hasNames(kind) && <span className="hidden w-46 shrink-0 py-2.5 @4xl:block">{t(`${kind}.owner`)}</span>}
        <div className="@container min-w-0 flex-1">
          <div className="hidden grid-cols-7 py-2.5 @min-[44rem]:grid">
            {weekdays.map((dayOfWeek) => (
              <span key={dayOfWeek}>{formatWeekday(dayOfWeek, 'short')}</span>
            ))}
          </div>
        </div>
      </div>
      <ul className="divide-y">
        {owners.map((owner) => (
          <li key={owner.id} className="py-1 @min-[44rem]:px-2 @4xl:flex">
            {hasNames(kind) && (
              <PersonName name={owner.name} className="py-1 pr-4 @4xl:w-46 @4xl:shrink-0 @4xl:self-center" />
            )}
            {/* Own @container: the days size to the room next to the name */}
            <div className="@container min-w-0 flex-1 @4xl:self-center">
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] @min-[44rem]:grid-cols-7">
                {weekdays.map((dayOfWeek) => (
                  <li
                    key={dayOfWeek}
                    className="flex items-center gap-2 py-1 @min-[44rem]:@max-[53rem]:**:data-[slot=hours-icon]:hidden"
                  >
                    <span aria-hidden className="w-7 shrink-0 text-muted-foreground @min-[44rem]:hidden">
                      {formatWeekday(dayOfWeek, 'short')}
                    </span>
                    <WeekDayDialog kind={kind} owner={owner} dayOfWeek={dayOfWeek} />
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}
