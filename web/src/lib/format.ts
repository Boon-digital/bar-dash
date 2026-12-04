import type { Language } from '@bardash/shared'
import { i18n } from './i18n'

// How each language writes a date. en-GB and not en-US: the day first
const locales: Record<Language, string> = { en: 'en-GB', nl: 'nl-NL' }

function format(iso: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locales[i18n.language as Language], options).format(new Date(iso))
}

// "2026-05-15T09:00:00.000Z" → "15 May 2026", or "15 mei 2026" in Dutch
export function formatDate(iso: string) {
  return format(iso, { day: 'numeric', month: 'short', year: 'numeric' })
}

// With the time: "15 May 2026, 11:00"
export function formatDateTime(iso: string) {
  return format(iso, { dateStyle: 'medium', timeStyle: 'short' })
}

// A date without a time: "2026-12-24" → "Thu 24 Dec", or "do 24 dec" in Dutch. The year only when it is another year
export function formatDay(day: string) {
  const otherYear = !day.startsWith(String(new Date().getFullYear()))

  // UTC: new Date('2026-12-24') is midnight in UTC, and in another timezone that can be the day before
  return format(day, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: otherYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  }).replace(',', '')
}

// 0 → "Monday" or "Mon", 6 → "Sunday" or "Sun"
export function formatWeekday(dayOfWeek: number, length: 'long' | 'short') {
  // 1 January 2024 was a Monday
  const name = format(`2024-01-0${dayOfWeek + 1}`, { weekday: length, timeZone: 'UTC' })

  // Dutch writes days without a capital, but here they always stand alone
  return name.charAt(0).toUpperCase() + name.slice(1)
}
