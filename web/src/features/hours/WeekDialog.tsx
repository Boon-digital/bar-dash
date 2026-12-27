import { useId, useState, type SubmitEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { HoursOwner } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { FieldError, FieldLabel } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import { formatWeekday } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSaveWeek } from './api'
import { changeDay, hasNames, isSameTime, normalHours, suggestHours, weekdays, type HoursKind } from './hours'
import { HoursButton } from './HoursButton'
import { HoursFields } from './HoursFields'

interface Props {
  kind: HoursKind
  owner: HoursOwner
  // The day of the button. The dialog shows the whole week, and starts at this day
  dayOfWeek: number
}

export function WeekDialog({ kind, owner, dayOfWeek }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const [open, setOpen] = useState(false)
  const fieldId = (day: number) => `${id}-${day}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <HoursButton
            kind={kind}
            label={`${owner.name}, ${formatWeekday(dayOfWeek, 'long')}`}
            hours={normalHours(owner.week, dayOfWeek)}
          />
        }
      />
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-130"
        initialFocus={() => document.getElementById(fieldId(dayOfWeek))}
      >
        <DialogHeader>
          <DialogTitle>{hasNames(kind) ? owner.name : t(`${kind}.title`)}</DialogTitle>
          <DialogDescription>{t('hours.everyWeek')}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so it starts with the saved hours */}
        <WeekForm kind={kind} owner={owner} clickedDay={dayOfWeek} fieldId={fieldId} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

interface FormProps {
  kind: HoursKind
  owner: HoursOwner
  clickedDay: number
  fieldId: (dayOfWeek: number) => string
  onSaved: () => void
}

function WeekForm({ kind, owner, clickedDay, fieldId, onSaved }: FormProps) {
  const { t } = useTranslation()
  const saveWeek = useSaveWeek(kind)
  const [week, setWeek] = useState(owner.week)

  async function save(event: SubmitEvent) {
    event.preventDefault()

    try {
      await saveWeek.mutateAsync({ ownerId: owner.id, week })
      toast.success(t(`${kind}.saved`, { name: owner.name }))
      onSaved()
    } catch {
      // The form shows saveWeek.error
    }
  }

  return (
    <form onSubmit={(event) => void save(event)} className="flex min-w-0 flex-col gap-5">
      <ul className="flex flex-col gap-0.5">
        {weekdays.map((dayOfWeek) => {
          const day = formatWeekday(dayOfWeek, 'long')
          const isClicked = dayOfWeek === clickedDay

          return (
            <li
              key={dayOfWeek}
              className={cn(
                'flex gap-2 rounded-lg px-2 py-1',
                // The fields are see-through: without their own background they take the highlight color
                isClicked &&
                  'bg-muted **:data-[slot=select-trigger]:bg-popover dark:**:data-[slot=select-trigger]:bg-popover',
              )}
            >
              <FieldLabel
                htmlFor={fieldId(dayOfWeek)}
                className={cn('h-8 w-22 shrink-0 items-center', isClicked && 'font-semibold')}
              >
                {day}
              </FieldLabel>
              <div className="min-w-0 flex-1">
                <HoursFields
                  kind={kind}
                  id={fieldId(dayOfWeek)}
                  label={day}
                  value={normalHours(week, dayOfWeek)}
                  suggestion={suggestHours(kind, week, dayOfWeek)}
                  onChange={(hours) => setWeek(changeDay(week, dayOfWeek, hours))}
                />
              </div>
            </li>
          )
        })}
      </ul>
      {saveWeek.error && <FieldError>{errorMessage(saveWeek.error)}</FieldError>}

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{t('common.cancel')}</DialogClose>
        <Button type="submit" disabled={saveWeek.isPending || week.some((day) => isSameTime(kind, day))}>
          {t('common.save')}
        </Button>
      </DialogFooter>
    </form>
  )
}
