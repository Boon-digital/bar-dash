import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Field, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { closingTimes, isNextDay, times } from './hours'

interface Props {
  label: string
  // Only for a screen reader
  hideLabel?: boolean
  // Empty = not picked yet
  value: string
  invalid?: boolean
  onChange: (time: string) => void
}

export function TimeSelect(props: Props) {
  return <TimeField {...props} options={times.map((time) => ({ value: time, label: time }))} />
}

// Times after the start, then those of the next day. Only the list says "next day"
export function EndTimeSelect({ startTime, ...props }: Props & { startTime: string }) {
  const { t } = useTranslation()
  const options = closingTimes(startTime).map((time) => ({
    value: time,
    label: isNextDay({ startTime, endTime: time }) ? `${time} (${t('hours.nextDay')})` : time,
  }))

  return <TimeField {...props} options={options} />
}

interface TimeFieldProps extends Props {
  options: { value: string; label: string }[]
}

function TimeField({ label, hideLabel = false, value, options, invalid = false, onChange }: TimeFieldProps) {
  const id = useId()

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id} className={cn(hideLabel && 'sr-only')}>
        {label}
      </FieldLabel>
      <Select value={value} onValueChange={(time) => time && onChange(time)}>
        <SelectTrigger id={id} className="w-full" aria-invalid={invalid}>
          <SelectValue>{value || '–'}</SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} className="max-h-64 w-auto">
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
