import { Ban } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DayHours } from '@/features/hours/hours'
import { useRosterText } from '../roster-text'

// "Unavailable", with "Every week" or the reason below it. In a narrow column the text is more important than the icon.
// The element around it needs the class @container
export function UnavailableText({ availability }: { availability: DayHours }) {
  const { t } = useTranslation()
  const text = useRosterText()

  return (
    <>
      <Ban aria-hidden className="hidden size-3.5 shrink-0 @min-[7rem]:block" />
      <span className="min-w-0">
        <span className="block truncate font-medium">{t('roster.unavailable')}</span>
        <span className="block truncate">{text.unavailable(availability)}</span>
      </span>
    </>
  )
}
