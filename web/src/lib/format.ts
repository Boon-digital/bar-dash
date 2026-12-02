const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

// "2026-01-15T09:00:00.000Z" → "15 Jan 2026"
export function formatDate(iso: string) {
  return dateFormat.format(new Date(iso))
}
