import { useState, type SubmitEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { HoursOwner } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { FieldError, FieldGroup } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { errorMessage } from '@/lib/api'
import { formatWeekday } from '@/lib/format'
import { useSaveWeek } from './api'
import { isSameTime, normalHours, suggestHours, weekdays, type HoursKind } from './hours'
import { HoursButton } from './HoursButton'
import { HoursFields } from './HoursFields'

interface Props {
  kind: HoursKind
  // The bar, or the person
  owner: HoursOwner
  dayOfWeek: number
}

// The hours of one day of the normal week. Click them to change them
export function WeekDayDialog({ kind, owner, dayOfWeek }: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const day = formatWeekday(dayOfWeek, 'long')

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<HoursButton kind={kind} label={`${owner.name}, ${day}`} hours={normalHours(owner.week, dayOfWeek)} />}
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{day}</DialogTitle>
          <DialogDescription>{t('hours.everyWeek', { name: owner.name })}</DialogDescription>
        </DialogHeader>
        {/* Only exists while the dialog is open, so it always starts with the saved hours */}
        <WeekDayForm kind={kind} owner={owner} dayOfWeek={dayOfWeek} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function WeekDayForm({ kind, owner, dayOfWeek, onSaved }: Props & { onSaved: () => void }) {
  const { t } = useTranslation()
  const { week } = owner
  const saveWeek = useSaveWeek(kind)
  const [hours, setHours] = useState(() => normalHours(week, dayOfWeek))
  const [everyDay, setEveryDay] = useState(false)

  async function save(event: SubmitEvent) {
    // Otherwise the browser loads the page again
    event.preventDefault()
    const changed = everyDay ? weekdays : [dayOfWeek]
    const others = week.filter((day) => !changed.includes(day.dayOfWeek))
    // A closed day is not in the list
    const open = hours ? changed.map((day) => ({ dayOfWeek: day, ...hours })) : []

    try {
      await saveWeek.mutateAsync({ ownerId: owner.id, week: [...others, ...open] })
      toast.success(t(`${kind}.saved`, { name: owner.name }))
      onSaved()
    } catch {
      // The form shows saveWeek.error
    }
  }

  return (
    <form onSubmit={(event) => void save(event)} className="flex flex-col gap-6">
      <FieldGroup>
        <HoursFields kind={kind} value={hours} suggestion={suggestHours(kind, week, dayOfWeek)} onChange={setHours} />
        <Label className="cursor-pointer font-normal">
          <Checkbox checked={everyDay} onCheckedChange={setEveryDay} />
          {hours ? t('hours.everyDay') : t(`${kind}.everyDayClosed`)}
        </Label>
        {saveWeek.error && <FieldError>{errorMessage(saveWeek.error)}</FieldError>}
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{t('common.cancel')}</DialogClose>
        <Button type="submit" disabled={saveWeek.isPending || isSameTime(kind, hours)}>
          {t('common.save')}
        </Button>
      </DialogFooter>
    </form>
  )
}
