import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { enGB, nl, type Locale } from 'react-day-picker/locale'
import { useTranslation } from 'react-i18next'
import type { Language } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatDay } from '@/lib/format'

const calendarLocales: Record<Language, Locale> = { en: enGB, nl }

// The calendar uses Date, we use "2026-12-24". Both in local time, so the date never shifts
function toDate(day: string) {
  return new Date(`${day}T00:00:00`)
}

function fromDate(date: Date) {
  // sv-SE writes dates as 2026-12-24
  return date.toLocaleDateString('sv-SE')
}

interface Props {
  id: string
  value: string
  onChange: (day: string) => void
  min?: string
  text?: string
  'aria-label'?: string
  week?: { start: string; end: string }
}

// Week mode: a band over the week you point at and the week you see
const weekStyles = {
  week: 'mt-2 flex w-full rounded-(--cell-radius) hover:bg-muted',
  day_button: 'hover:bg-transparent dark:hover:bg-transparent hover:text-inherit dark:hover:text-inherit',
}
// !: overrides the colors of today and other months
const chosenWeek =
  'bg-primary! text-primary-foreground! rounded-none first:rounded-l-(--cell-radius) last:rounded-r-(--cell-radius)'

export function DatePicker({ id, value, onChange, min, text, week, 'aria-label': label }: Props) {
  const { i18n } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        aria-label={label}
        render={<Button type="button" variant="outline" className="w-full justify-start font-normal" />}
      >
        <CalendarDays className="text-muted-foreground" />
        {text ?? formatDay(value)}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          // required: clicking the same day does not clear it
          required
          autoFocus
          locale={calendarLocales[i18n.language as Language]}
          selected={toDate(value)}
          defaultMonth={toDate(value)}
          disabled={min ? { before: toDate(min) } : undefined}
          classNames={week && weekStyles}
          modifiers={week && { chosenWeek: { from: toDate(week.start), to: toDate(week.end) } }}
          modifiersClassNames={{ chosenWeek }}
          onSelect={(date) => {
            onChange(fromDate(date))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
