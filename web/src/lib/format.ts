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
