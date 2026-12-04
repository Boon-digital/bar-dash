import { useTranslation } from 'react-i18next'
import { staffReasons, type HoursException } from '@bardash/shared'
import { formatDay } from '@/lib/format'
import { isWholeDay, type Hours, type HoursKind } from './hours'

// Gives a function that makes "16:00–02:00" or "All day" of hours, or "Closed" when there are none
export function useHoursText(kind: HoursKind) {
  const { t } = useTranslation()

  return (hours: Hours | null) => {
    if (!hours) return t(`${kind}.closed`)

    return isWholeDay(kind, hours) ? t('hours.allDay') : `${hours.startTime}–${hours.endTime}`
  }
}

// Gives a function for the reason of an exception. For the bar someone typed it, for the staff it comes from a list
export function useReasonText() {
  const { t } = useTranslation()

  return (reason: string) => {
    const staffReason = staffReasons.find((other) => other === reason)

    return staffReason ? t(`availability.reasons.${staffReason}`) : reason
  }
}

// "Thu 24 Dec", or "Tue 22 Dec – Mon 28 Dec"
export function formatDates({ startDate, endDate }: Pick<HoursException, 'startDate' | 'endDate'>) {
  return startDate === endDate ? formatDay(startDate) : `${formatDay(startDate)} – ${formatDay(endDate)}`
}
