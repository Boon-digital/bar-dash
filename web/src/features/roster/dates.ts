import { weekdayOf } from '@/features/hours/hours'

// A day is a text like "2026-12-24". Dates like that are in the right order when you compare them as text

export function addDays(day: string, amount: number) {
  const date = new Date(day)
  // UTC, because new Date('2026-12-24') is midnight in UTC
  date.setUTCDate(date.getUTCDate() + amount)

  return date.toISOString().slice(0, 10)
}

// Monday to Sunday, the week that this day is in
export function weekOf(day: string) {
  const monday = addDays(day, -weekdayOf(day))

  return [0, 1, 2, 3, 4, 5, 6].map((amount) => addDays(monday, amount))
}

// Week 1 is the week with the first Thursday of the year, so we count from the Thursday of this week
export function weekNumber(day: string) {
  const thursday = addDays(day, 3 - weekdayOf(day))
  const firstOfJanuary = `${thursday.slice(0, 4)}-01-01`
  const days = (Date.parse(thursday) - Date.parse(firstOfJanuary)) / (24 * 60 * 60 * 1000)

  return Math.floor(days / 7) + 1
}

// The date and time on the clock of the bar, e.g. "2026-12-24 18:05". In Swedish it is written like that
export function nowIn(timezone: string) {
  return new Date().toLocaleString('sv-SE', { timeZone: timezone }).slice(0, 16)
}
