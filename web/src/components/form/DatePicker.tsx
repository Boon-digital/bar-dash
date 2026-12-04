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
}

// A button with the date on it. Click it, and a calendar opens
export function DatePicker({ id, value, onChange, min }: Props) {
  const { i18n } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        render={<Button type="button" variant="outline" className="w-full justify-start font-normal" />}
      >
        <CalendarDays className="text-muted-foreground" />
        {formatDay(value)}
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
          onSelect={(date) => {
            onChange(fromDate(date))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
