// A day is a text like "2026-12-24": it sorts right as text

// 0 = Monday
export function weekdayOf(day: string) {
  return (new Date(day).getUTCDay() + 6) % 7
}

export function addDays(day: string, amount: number) {
  const date = new Date(day)
  // UTC: new Date('2026-12-24') is midnight UTC
  date.setUTCDate(date.getUTCDate() + amount)

  return date.toISOString().slice(0, 10)
}

export function weekOf(day: string) {
  const monday = addDays(day, -weekdayOf(day))

  return [0, 1, 2, 3, 4, 5, 6].map((amount) => addDays(monday, amount))
}

// ISO week: week 1 has the first Thursday of the year
export function weekNumber(day: string) {
  const thursday = addDays(day, 3 - weekdayOf(day))
  const firstOfJanuary = `${thursday.slice(0, 4)}-01-01`
  const days = (Date.parse(thursday) - Date.parse(firstOfJanuary)) / (24 * 60 * 60 * 1000)

  return Math.floor(days / 7) + 1
}
