import { weekNumber, weekOf, type Language } from '@bardash/shared'
import { escapeHtml } from '../../lib/mailer.ts'

// The one email about the roster (decision 177): the whole week of one person, with marks on what is different.
// Only text in, text out: loading and sending is in shift-emails.ts

// One shift in the email
export interface EmailLine {
  date: string
  startTime: string
  endTime: string
  position: string
  notes: string
  mark?: Mark
}

// What is different about a shift. A changed one knows what it was before
export type Mark =
  | { kind: 'new' }
  | { kind: 'changed'; before: Pick<EmailLine, 'date' | 'startTime' | 'endTime' | 'position'> }
  | { kind: 'cancelled' }

export interface WeekEmailInput {
  language: Language
  name: string
  company: string
  // publish: "Your schedule for week 51". change: the subject says what changed
  reason: 'publish' | 'change'
  // Any day of the week
  day: string
  lines: EmailLine[]
  // Opens this week in the app
  link: string
}

const texts = {
  en: {
    locale: 'en-GB',
    hello: (name: string) => `Hi ${name},`,
    intro: (week: number, period: string) => `Your schedule for week ${week} (${period}):`,
    empty: 'You have no shifts this week.',
    subject: {
      publish: (week: number) => `Your schedule for week ${week}`,
      new: (week: number, day: string) => `Week ${week} – new shift on ${day}`,
      changed: (week: number, day: string) => `Week ${week} – your ${day} shift changed`,
      cancelled: (week: number, day: string) => `Week ${week} – your ${day} shift is cancelled`,
      more: (week: number) => `Week ${week} – your schedule changed`,
    },
    mark: { new: 'New', changed: 'Changed', cancelled: 'Cancelled' },
    was: 'was',
    note: 'Note',
    link: 'See the schedule',
  },
  nl: {
    locale: 'nl-NL',
    hello: (name: string) => `Hoi ${name},`,
    intro: (week: number, period: string) => `Je rooster voor week ${week} (${period}):`,
    empty: 'Je hebt deze week geen diensten.',
    subject: {
      publish: (week: number) => `Je rooster voor week ${week}`,
      new: (week: number, day: string) => `Week ${week} – nieuwe dienst op ${day}`,
      changed: (week: number, day: string) => `Week ${week} – je dienst op ${day} is gewijzigd`,
      cancelled: (week: number, day: string) => `Week ${week} – je dienst op ${day} is geannuleerd`,
      more: (week: number) => `Week ${week} – je rooster is gewijzigd`,
    },
    mark: { new: 'Nieuw', changed: 'Gewijzigd', cancelled: 'Geannuleerd' },
    was: 'was',
    note: 'Notitie',
    link: 'Bekijk het rooster',
  },
}

// The colour of each mark in the HTML version
const markColors = { new: '#15803d', changed: '#b45309', cancelled: '#b91c1c' }

export function weekEmail(input: WeekEmailInput) {
  const text = texts[input.language]
  const days = weekOf(input.day)
  const week = weekNumber(input.day)
  // UTC everywhere: a day like "2026-12-24" is midnight in UTC, so it never moves to another day
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(text.locale, { ...options, timeZone: 'UTC' })
  const dayText = (day: string) => format({ weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(day))
  const period = format({ day: 'numeric', month: 'short' }).formatRange(new Date(days[0]!), new Date(days[6]!))
  const lines = [...input.lines].sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))

  function subject() {
    if (input.reason === 'publish') return text.subject.publish(week)

    const marked = lines.filter((line) => line.mark)

    if (marked.length !== 1) return text.subject.more(week)

    const [line] = marked
    const weekday = format({ weekday: 'long' }).format(new Date(line!.date))

    return text.subject[line!.mark!.kind](week, weekday)
  }

  // "Changed (was Thu 18 Dec, 18:00–23:00)": only what is different. Only the note changed? Then just "Changed"
  function markText(line: EmailLine) {
    const { mark } = line

    if (!mark) return ''

    if (mark.kind !== 'changed') return text.mark[mark.kind]

    const { before } = mark
    const was = [
      before.date !== line.date && dayText(before.date),
      (before.startTime !== line.startTime || before.endTime !== line.endTime) && timesOf(before),
      before.position !== line.position && before.position,
    ].filter(Boolean)

    return was.length > 0 ? `${text.mark.changed} (${text.was} ${was.join(', ')})` : text.mark.changed
  }

  const first = input.name.split(' ')[0] ?? input.name
  // Only cancelled shifts left, or none at all? Then the email says so, below the list
  const hasWork = lines.some((line) => line.mark?.kind !== 'cancelled')
  const plain = [
    text.hello(first),
    '',
    text.intro(week, period),
    '',
    ...lines.flatMap((line) => [
      [dayText(line.date), timesOf(line), line.position, markText(line)].filter(Boolean).join(' · '),
      ...(line.notes && line.mark?.kind !== 'cancelled' ? [`   ${text.note}: ${line.notes}`] : []),
    ]),
    ...(hasWork ? [] : [...(lines.length > 0 ? [''] : []), text.empty]),
    '',
    `${text.link}: ${input.link}`,
    '',
    input.company,
  ].join('\n')

  const cell = 'padding: 6px 16px 6px 0; white-space: nowrap; vertical-align: top;'
  const rows = lines.map((line) => {
    const isCancelled = line.mark?.kind === 'cancelled'
    const struck = isCancelled ? ' color: #9ca3af; text-decoration: line-through;' : ''
    const mark = line.mark
      ? `<strong style="color: ${markColors[line.mark.kind]};">${escapeHtml(markText(line))}</strong>`
      : ''
    const notes =
      line.notes && !isCancelled
        ? `<div style="color: #6b7280;">${escapeHtml(`${text.note}: ${line.notes}`)}</div>`
        : ''

    return (
      '<tr>' +
      `<td style="${cell}${struck}">${escapeHtml(dayText(line.date))}</td>` +
      `<td style="${cell}${struck}">${escapeHtml(timesOf(line))}</td>` +
      `<td style="${cell}${struck}">${escapeHtml(line.position)}${notes}</td>` +
      `<td style="${cell}">${mark}</td>` +
      '</tr>'
    )
  })
  const html =
    '<div style="font-family: Arial, sans-serif; font-size: 15px; line-height: 1.5; color: #1f2937;">' +
    `<p>${escapeHtml(text.hello(first))}</p>` +
    `<p>${escapeHtml(text.intro(week, period))}</p>` +
    (lines.length > 0
      ? `<table cellpadding="0" cellspacing="0" style="border-collapse: collapse;">${rows.join('')}</table>`
      : '') +
    (hasWork ? '' : `<p>${escapeHtml(text.empty)}</p>`) +
    `<p><a href="${escapeHtml(input.link)}">${escapeHtml(text.link)}</a></p>` +
    `<p style="color: #6b7280;">${escapeHtml(input.company)}</p>` +
    '</div>'

  return { subject: subject(), text: plain, html }
}

function timesOf({ startTime, endTime }: Pick<EmailLine, 'startTime' | 'endTime'>) {
  return `${startTime}–${endTime}`
}
