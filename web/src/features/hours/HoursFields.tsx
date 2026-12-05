import { useTranslation } from 'react-i18next'
import { allDay } from '@bardash/shared'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldError } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { firstTimes, isSameTime, isWholeDay, type Hours, type HoursKind } from './hours'
import { EndTimeSelect, TimeSelect } from './TimeSelect'

interface Props {
  kind: HoursKind
  // null = closed
  value: Hours | null
  // The hours to start with when you switch from closed to open
  suggestion: Hours
  onChange: (hours: Hours | null) => void
}

// Open or closed, and the times. A day of the normal week and an exception both use it, so they work the same.
// A person can also be available all day. Then there are no times to pick
export function HoursFields({ kind, value, suggestion, onChange }: Props) {
  const { t } = useTranslation()
  const wholeDay = isWholeDay(kind, value)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Label className="cursor-pointer">
          <Switch checked={value !== null} onCheckedChange={(isOpen) => onChange(isOpen ? suggestion : null)} />
          {value ? t(`${kind}.isOpen`) : t(`${kind}.closed`)}
        </Label>
        {value && kind === 'availability' && (
          <Label className="cursor-pointer font-normal">
            <Checkbox checked={wholeDay} onCheckedChange={(checked) => onChange(checked ? allDay : firstTimes)} />
            {t('hours.allDay')}
          </Label>
        )}
      </div>
      {value && !wholeDay && <TimeFields kind={kind} value={value} onChange={onChange} />}
    </div>
  )
}

interface TimeFieldsProps {
  kind: HoursKind
  value: Hours
  onChange: (hours: Hours) => void
}

function TimeFields({ kind, value, onChange }: TimeFieldsProps) {
  const { t } = useTranslation()
  const { startTime, endTime } = value
  const isSame = isSameTime(kind, value)

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <TimeSelect
          label={t(`${kind}.start`)}
          value={startTime}
          onChange={(time) => onChange({ startTime: time, endTime })}
        />
        <EndTimeSelect
          label={t(`${kind}.end`)}
          value={endTime}
          startTime={startTime}
          invalid={isSame}
          onChange={(time) => onChange({ startTime, endTime: time })}
        />
      </div>
      {isSame && <FieldError>{t('hours.sameTime')}</FieldError>}
    </div>
  )
}
