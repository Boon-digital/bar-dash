import type { Language } from '@bardash/shared'
import { i18n } from './i18n'

// en-GB, not en-US: day first
const locales: Record<Language, string> = { en: 'en-GB', nl: 'nl-NL' }

function format(iso: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locales[i18n.language as Language], options).format(new Date(iso))
}

export function formatDate(iso: string) {
  return format(iso, { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatDateTime(iso: string) {
  return format(iso, { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatDay(day: string) {
  const otherYear = !day.startsWith(String(new Date().getFullYear()))

  // UTC: new Date('2026-12-24') is midnight UTC
  return format(day, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: otherYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  }).replace(',', '')
}

export function formatPeriod(from: string, to: string) {
  return new Intl.DateTimeFormat(locales[i18n.language as Language], {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).formatRange(new Date(from), new Date(to))
}

export function formatList(items: string[]) {
  return new Intl.ListFormat(locales[i18n.language as Language], { type: 'conjunction' }).format(items)
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat(locales[i18n.language as Language], { maximumFractionDigits: 2 }).format(value)
}

export function formatWeekday(dayOfWeek: number, length: 'long' | 'short') {
  // 1 January 2024 was a Monday
  const name = format(`2024-01-0${dayOfWeek + 1}`, { weekday: length, timeZone: 'UTC' })

  // Dutch days have no capital, but here they stand alone
  return name.charAt(0).toUpperCase() + name.slice(1)
}

// "Ruben de Boer" → "RB", "Ruben" → "RU"
export function initials(name: string) {
  const words = name.trim().split(/\s+/)
  const first = words[0] ?? ''
  const last = words.length > 1 ? (words.at(-1) ?? '') : ''

  return (first.charAt(0) + (last ? last.charAt(0) : first.charAt(1))).toUpperCase()
}
