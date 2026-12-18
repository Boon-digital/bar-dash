import { describe, expect, it } from 'vitest'
import { weekEmail, type EmailLine, type WeekEmailInput } from '../../../src/modules/shifts/week-email.ts'

// The text of the one roster email (decision 177). The routes test who gets it, this tests what is in it

const line = (change: Partial<EmailLine> = {}): EmailLine => ({
  date: '2099-12-04',
  startTime: '18:00',
  endTime: '23:00',
  position: 'Bar',
  notes: '',
  ...change,
})

const email = (change: Partial<WeekEmailInput> = {}) =>
  weekEmail({
    language: 'en',
    name: 'Lisa de Vries',
    company: 'De Kroeg',
    reason: 'change',
    day: '2099-12-04',
    lines: [line()],
    link: 'https://bar.test/roster?date=2099-11-30',
    ...change,
  })

describe('the roster email', () => {
  it('lists the whole week in order, with the period and a link', () => {
    const { text } = email({ lines: [line(), line({ date: '2099-11-30', startTime: '12:00', endTime: '17:00' })] })

    expect(text).toBe(
      [
        'Hi Lisa,',
        '',
        // Intl puts thin spaces around the dash of a period
        'Your schedule for week 49 (30 Nov\u2009–\u20096 Dec):',
        '',
        'Mon 30 Nov · 12:00–17:00 · Bar',
        'Fri 4 Dec · 18:00–23:00 · Bar',
        '',
        'See the schedule: https://bar.test/roster?date=2099-11-30',
        '',
        'De Kroeg',
      ].join('\n'),
    )
  })

  it('says what changed, and only that', () => {
    const before = { date: '2099-12-04', startTime: '18:00', endTime: '23:00', position: 'Bar' }
    const marked = (after: Partial<EmailLine>) =>
      email({ lines: [line({ ...after, mark: { kind: 'changed', before } })] }).text

    expect(marked({ startTime: '19:00' })).toContain('Changed (was 18:00–23:00)')
    expect(marked({ position: 'Kitchen' })).toContain('Changed (was Bar)')
    expect(marked({ date: '2099-12-03', endTime: '01:00' })).toContain('Changed (was Fri 4 Dec, 18:00–23:00)')
    // Only the note: there is nothing to say it was
    expect(marked({ notes: 'Bring your black shirt' })).toContain('Bar · Changed\n   Note: Bring your black shirt')
  })

  it('has a subject that says what happened', () => {
    const subject = (lines: EmailLine[], reason: WeekEmailInput['reason'] = 'change') =>
      email({ lines, reason }).subject

    expect(subject([line({ mark: { kind: 'new' } })], 'publish')).toBe('Your schedule for week 49')
    expect(subject([line({ mark: { kind: 'new' } })])).toBe('Week 49 – new shift on Friday')
    expect(subject([line({ mark: { kind: 'cancelled' } })])).toBe('Week 49 – your Friday shift is cancelled')
    expect(subject([line({ mark: { kind: 'new' } }), line({ date: '2099-12-05', mark: { kind: 'cancelled' } })])).toBe(
      'Week 49 – your schedule changed',
    )
  })

  it('crosses out a cancelled shift, and says when nothing is left', () => {
    const { text, html } = email({ lines: [line({ notes: 'Open the bar', mark: { kind: 'cancelled' } })] })

    // The note of a shift that is gone does not matter any more
    expect(text).toContain('Fri 4 Dec · 18:00–23:00 · Bar · Cancelled\n\nYou have no shifts this week.')
    expect(text).not.toContain('Open the bar')
    expect(html).toContain('text-decoration: line-through')
  })

  it('is in Dutch when the person chose Dutch', () => {
    const { subject, text } = email({ language: 'nl', lines: [line({ mark: { kind: 'new' } })] })

    expect(subject).toBe('Week 49 – nieuwe dienst op vrijdag')
    expect(text).toContain('Hoi Lisa,')
    expect(text).toContain('vr 4 dec · 18:00–23:00 · Bar · Nieuw')
  })

  it('never lets a name or a note become HTML', () => {
    const { html } = email({ name: '<b>Lisa</b>', lines: [line({ notes: '<script>alert(1)</script>' })] })

    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
    expect(html).toContain('Hi &lt;b&gt;Lisa&lt;/b&gt;,')
  })
})
