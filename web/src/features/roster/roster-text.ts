import { useTranslation } from 'react-i18next'
import type { Hours, ShiftChange } from '@bardash/shared'
import type { DayHours } from '@/features/hours/hours'
import { useHoursText, useReasonText } from '@/features/hours/hours-text'
import { formatDay, formatNumber } from '@/lib/format'
import type { Problem, ShiftLook } from './roster'

export function timesText({ startTime, endTime }: Hours) {
  return `${startTime}–${endTime}`
}

export function useRosterText() {
  const { t } = useTranslation()
  const availabilityText = useHoursText('availability')
  const openingText = useHoursText('openingHours')
  const reasonText = useReasonText()

  const all = (hours: Hours[], toText: (hours: Hours) => string) => hours.map(toText).join(', ')

  function problemText(problem: Problem, name: string) {
    switch (problem.kind) {
      case 'unavailable':
        return problem.reason
          ? t('roster.problems.unavailableReason', { name, reason: reasonText(problem.reason) })
          : t('roster.problems.unavailable', { name })
      case 'outsideAvailability':
        return t('roster.problems.outsideAvailability', { name, hours: all(problem.hours, availabilityText) })
      case 'overlap':
        return t('roster.problems.overlap', { name, hours: timesText(problem.other) })
      case 'outsideOpeningHours':
        return t('roster.problems.outsideOpeningHours', { hours: all(problem.hours, openingText) })
      default:
        return t(`roster.problems.${problem.kind}`, { name })
    }
  }

  // "Fri 4 Dec · 18:00–23:00 · Bar · Changed (was 17:00–23:00)"
  function changeText(change: ShiftChange) {
    const { shift } = change
    const line = [formatDay(shift.date), timesText(shift), shift.position.name].join(' · ')

    if (change.kind !== 'changed') return `${line} · ${t(`roster.updates.${change.kind}`)}`

    const { before } = change
    const was = [
      before.date !== shift.date && formatDay(before.date),
      timesText(before) !== timesText(shift) && timesText(before),
      before.position.id !== shift.position.id && before.position.name,
    ].filter(Boolean)

    // Only the note is left
    if (was.length === 0) return `${line} · ${t('roster.updates.noteChanged')}`

    return `${line} · ${t('roster.updates.changed', { before: was.join(', ') })}`
  }

  return {
    change: changeText,

    hours: (amount: number) => t('roster.hours', { hours: formatNumber(amount) }),

    opening: ({ hours, exception }: DayHours) =>
      [hours.length === 0 ? openingText(null) : all(hours, openingText), exception?.reason].filter(Boolean).join(' · '),

    unavailable: ({ exception }: DayHours) => (exception ? reasonText(exception.reason) : t('roster.everyWeek')),

    problem: problemText,

    warning: (problems: Problem[], name: string) =>
      problems.map((problem) => problemText(problem, name)).join('. ') || undefined,

    shift: (look: ShiftLook, name: string, isSick: boolean) =>
      [
        name,
        formatDay(look.date),
        timesText(look),
        look.position?.name,
        look.status === 'draft' && t('roster.draft'),
        isSick && t('roster.sick'),
      ]
        .filter(Boolean)
        .join(', '),
  }
}
