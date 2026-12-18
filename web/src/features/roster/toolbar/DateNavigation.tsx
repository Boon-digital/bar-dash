import { Calendar1, ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { addDays, weekNumber, weekOf } from '@bardash/shared'
import { DatePicker } from '@/components/form/DatePicker'
import { IconButton } from '@/components/form/IconButton'
import { Button } from '@/components/ui/button'
import { formatDay, formatPeriod } from '@/lib/format'
import type { RosterView } from '../RosterPage'

interface Props {
  view: RosterView
  day: string
  // Without a day it is today, just like the date in the address
  onChange: (day?: string) => void
}

// One week or one day back and forward, pick a date, or jump back to today
export function DateNavigation({ view, day, onChange }: Props) {
  const { t } = useTranslation()
  const step = view === 'week' ? 7 : 1
  const days = weekOf(day)
  const text =
    view === 'week'
      ? `${t('roster.weekNumber', { number: weekNumber(day) })} · ${formatPeriod(days[0]!, days[6]!)}`
      : formatDay(day)

  return (
    <div className="flex items-center gap-1">
      <IconButton
        variant="outline"
        size="icon"
        label={t(view === 'week' ? 'roster.goToThisWeek' : 'roster.goToToday')}
        onClick={() => onChange()}
      >
        <Calendar1 />
      </IconButton>
      <Button
        variant="outline"
        size="icon"
        aria-label={t(view === 'week' ? 'roster.previousWeek' : 'roster.previousDay')}
        onClick={() => onChange(addDays(day, -step))}
      >
        <ChevronLeft />
      </Button>
      <div className="w-60">
        <DatePicker
          id="roster-date"
          aria-label={`${t('roster.pickDate')}: ${text}`}
          value={day}
          text={text}
          week={view === 'week' ? { start: days[0]!, end: days[6]! } : undefined}
          onChange={onChange}
        />
      </div>
      <Button
        variant="outline"
        size="icon"
        aria-label={t(view === 'week' ? 'roster.nextWeek' : 'roster.nextDay')}
        onClick={() => onChange(addDays(day, step))}
      >
        <ChevronRight />
      </Button>
    </div>
  )
}
