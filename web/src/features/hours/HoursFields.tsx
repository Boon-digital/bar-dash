import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { allDay } from '@bardash/shared'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { closingTimes, firstTimes, isNextDay, isSameTime, isWholeDay, times, type Hours, type HoursKind } from './hours'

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
          options={times.map((time) => ({ value: time, label: time }))}
          onChange={(time) => onChange({ startTime: time, endTime })}
        />
        <TimeSelect
          label={t(`${kind}.end`)}
          hint={isNextDay(value) ? t('hours.nextDay') : undefined}
          value={endTime}
          invalid={isSame}
          options={closingTimes(startTime).map((time) => ({
            value: time,
            label: isNextDay({ startTime, endTime: time }) ? `${time} (${t('hours.nextDay')})` : time,
          }))}
          onChange={(time) => onChange({ startTime, endTime: time })}
        />
      </div>
      {isSame && <FieldError>{t('hours.sameTime')}</FieldError>}
    </div>
  )
}

interface TimeSelectProps {
  label: string
  // A short text under the field
  hint?: string
  value: string
  options: { value: string; label: string }[]
  invalid?: boolean
  onChange: (time: string) => void
}

function TimeSelect({ label, hint, value, options, invalid = false, onChange }: TimeSelectProps) {
  const id = useId()

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={(time) => time && onChange(time)}>
        <SelectTrigger id={id} className="w-full" aria-invalid={invalid}>
          <SelectValue>{value}</SelectValue>
        </SelectTrigger>
        {/* Below the field and not too high: it is a long list */}
        <SelectContent alignItemWithTrigger={false} className="max-h-64 w-auto">
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {/* On its own line, so it always fits: some themes have wide letters, and the Dutch text is longer */}
      {hint && <FieldDescription className="text-xs">{hint}</FieldDescription>}
    </Field>
  )
}
