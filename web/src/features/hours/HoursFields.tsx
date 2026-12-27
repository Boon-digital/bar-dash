import { useTranslation } from 'react-i18next'
import { allDay, type Hours } from '@bardash/shared'
import { FieldError } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { choiceOf, choicesOf, isSameTime, type HoursChoice, type HoursKind } from './hours'
import { EndTimeSelect, TimeSelect } from './TimeSelect'

interface Props {
  kind: HoursKind
  // Of the choice: give it a label with this htmlFor
  id: string
  // What the hours are for, e.g. "Friday". Only a screen reader gets it, with the times
  label: string
  // null = closed
  value: Hours | null
  // The times to start with when you pick set hours
  suggestion: Hours
  onChange: (hours: Hours | null) => void
}

// One choice, and the times only when they matter. Next to each other when there is room
export function HoursFields({ kind, id, label, value, suggestion, onChange }: Props) {
  const { t } = useTranslation()
  const choice = choiceOf(kind, value)
  const texts: Record<HoursChoice, string> = {
    allDay: t('hours.allDay'),
    setHours: t(`${kind}.setHours`),
    closed: t(`${kind}.closed`),
  }

  function choose(next: HoursChoice) {
    if (next === choice) return

    const hours: Record<HoursChoice, Hours | null> = { allDay, setHours: suggestion, closed: null }

    onChange(hours[next])
  }

  return (
    <div className="@container">
      <div className="grid gap-2 @min-[22.5rem]:grid-cols-[8.5rem_minmax(0,1fr)]">
        <Select value={choice} onValueChange={(next) => next && choose(next)}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue>{texts[choice]}</SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {choicesOf(kind).map((other) => (
              <SelectItem key={other} value={other}>
                {texts[other]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {value && choice === 'setHours' && <TimeFields kind={kind} label={label} value={value} onChange={onChange} />}
      </div>
    </div>
  )
}

interface TimeFieldsProps {
  kind: HoursKind
  label: string
  value: Hours
  onChange: (hours: Hours) => void
}

function TimeFields({ kind, label, value, onChange }: TimeFieldsProps) {
  const { t } = useTranslation()
  const { startTime, endTime } = value
  const isSame = isSameTime(kind, value)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <TimeSelect
          label={`${label}, ${t(`${kind}.start`)}`}
          hideLabel
          value={startTime}
          onChange={(time) => onChange({ startTime: time, endTime })}
        />
        <span aria-hidden className="text-muted-foreground">
          –
        </span>
        <EndTimeSelect
          label={`${label}, ${t(`${kind}.end`)}`}
          hideLabel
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
