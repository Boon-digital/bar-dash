import { useTranslation } from 'react-i18next'
import type { DayHours, Hours } from '@/features/hours/hours'
import { useHoursText, useReasonText } from '@/features/hours/hours-text'
import { formatDay, formatNumber } from '@/lib/format'
import type { Problem, ShiftLook } from './roster'

// "18:00–02:00"
export function timesText({ startTime, endTime }: Hours) {
  return `${startTime}–${endTime}`
}

// Gives functions for the texts that more parts of the roster need
export function useRosterText() {
  const { t } = useTranslation()
  const availabilityText = useHoursText('availability')
  const openingText = useHoursText('openingHours')
  const reasonText = useReasonText()

  // Two blocks when there is a break: "12:00–15:00, 17:00–23:00"
  const all = (hours: Hours[], toText: (hours: Hours) => string) => hours.map(toText).join(', ')

  // Why a shift may be a mistake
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

  return {
    // 26 → "26h"
    hours: (amount: number) => t('roster.hours', { hours: formatNumber(amount) }),

    // Above a day: "16:00–02:00", or "Closed · Christmas"
    opening: ({ hours, exception }: DayHours) =>
      [hours.length === 0 ? openingText(null) : all(hours, openingText), exception?.reason].filter(Boolean).join(' · '),

    // Below "Unavailable": "Every week", or the reason if there is one
    unavailable: ({ exception }: DayHours) => (exception ? reasonText(exception.reason) : t('roster.everyWeek')),

    problem: problemText,

    // All warnings of a shift in one text, for when you point at it. Undefined when there are none
    warning: (problems: Problem[], name: string) =>
      problems.map((problem) => problemText(problem, name)).join('. ') || undefined,

    // What a screen reader says: "Lisa, Fri 4 Dec, 18:00–02:00, Bar, Draft"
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
