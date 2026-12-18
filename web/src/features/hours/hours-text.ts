import { useTranslation } from 'react-i18next'
import { staffReasons, type Hours, type HoursException } from '@bardash/shared'
import { formatDay } from '@/lib/format'
import { isWholeDay, type HoursKind } from './hours'

export function useHoursText(kind: HoursKind) {
  const { t } = useTranslation()

  return (hours: Hours | null) => {
    if (!hours) return t(`${kind}.closed`)

    return isWholeDay(kind, hours) ? t('hours.allDay') : `${hours.startTime}–${hours.endTime}`
  }
}

export function useReasonText() {
  const { t } = useTranslation()

  return (reason: string) => {
    const staffReason = staffReasons.find((other) => other === reason)

    return staffReason ? t(`availability.reasons.${staffReason}`) : reason
  }
}

export function formatDates({ startDate, endDate }: Pick<HoursException, 'startDate' | 'endDate'>) {
  return startDate === endDate ? formatDay(startDate) : `${formatDay(startDate)} – ${formatDay(endDate)}`
}
