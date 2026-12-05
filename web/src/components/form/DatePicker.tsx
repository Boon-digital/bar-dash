import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { enGB, nl, type Locale } from 'react-day-picker/locale'
import { useTranslation } from 'react-i18next'
import type { Language } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatDay } from '@/lib/format'

// The names of the months and days. In both languages a week starts on Monday
const calendarLocales: Record<Language, Locale> = { en: enGB, nl }

// The calendar works with Date, we work with "2026-12-24". Both are the day on the clock of this computer,
// so the date never moves to the day before or after
function toDate(day: string) {
  return new Date(`${day}T00:00:00`)
}

function fromDate(date: Date) {
  // In Swedish a date is written like 2026-12-24
  return date.toLocaleDateString('sv-SE')
}

interface Props {
  id: string
  // A date like "2026-12-24"
  value: string
  onChange: (day: string) => void
  // The first day you can pick
  min?: string
  // Another text on the button than the date, e.g. the whole week
  text?: string
  // What the button is for, when there is no label next to it
  'aria-label'?: string
  // You pick a whole week, e.g. in the Week view of the roster: the first and the last day of the week you see now
  week?: { start: string; end: string }
}

// For picking a week. The calendar has a row per week: the row you point at gets a grey band, and the week you see now
// a band in the main color. The ends are round, the days in between are not.
// The button of a day has its own hover color, which would make a square in the band, so that one is gone
const weekStyles = {
  week: 'mt-2 flex w-full rounded-(--cell-radius) hover:bg-muted',
  day_button: 'hover:bg-transparent dark:hover:bg-transparent hover:text-inherit dark:hover:text-inherit',
}
// ! (important): today and the days of another month have their own colors, but in the band they get its colors
const chosenWeek =
  'bg-primary! text-primary-foreground! rounded-none first:rounded-l-(--cell-radius) last:rounded-r-(--cell-radius)'

// A button with the date on it. Click it, and a calendar opens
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
          // required: clicking the same day again does not make it empty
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
