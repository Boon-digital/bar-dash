// Weeks and days, for the web app and the API alike: the roster and the emails about it.
// A day is a text like "2026-12-24". Dates like that are in the right order when you compare them as text

// 0 = Monday ... 6 = Sunday
export function weekdayOf(day: string) {
  return (new Date(day).getUTCDay() + 6) % 7
}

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
