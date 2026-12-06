import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Field, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { closingTimes, isNextDay, times } from './hours'

interface Props {
  label: string
  // Empty = not picked yet
  value: string
  invalid?: boolean
  onChange: (time: string) => void
}

export function TimeSelect(props: Props) {
  return <TimeField {...props} options={times.map((time) => ({ value: time, label: time }))} />
}

// Starts with the times after the start, and then those of the next day. Only the list says "next day":
// the field itself stays one line, so the fields next to it stay in line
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

function TimeField({ label, value, options, invalid = false, onChange }: TimeFieldProps) {
  const id = useId()

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={(time) => time && onChange(time)}>
        <SelectTrigger id={id} className="w-full" aria-invalid={invalid}>
          <SelectValue>{value || '–'}</SelectValue>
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
    </Field>
  )
}
