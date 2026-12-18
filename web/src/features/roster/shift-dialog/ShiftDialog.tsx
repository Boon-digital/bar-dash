import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Thermometer, TriangleAlert, Undo2 } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { shiftInputSchema, weekOf, type ShiftInput } from '@bardash/shared'
import { DatePicker } from '@/components/form/DatePicker'
import { IconButton } from '@/components/form/IconButton'
import { StatusDot } from '@/components/states/StatusDot'
import { Segmented } from '@/components/form/Segmented'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useSaveException } from '@/features/hours/api'
import { EndTimeSelect, TimeSelect } from '@/features/hours/TimeSelect'
import { errorMessage } from '@/lib/api'
import { formatDay, formatList } from '@/lib/format'
import { cn } from '@/lib/utils'
import { shiftsQuery, useSaveShift } from '../api'
import type { Change } from '../change'
import { EmailCheckbox, useWarnNotSent } from '../EmailCheckbox'
import { isAvailable, lastPosition, warningsOf, type Roster, type RosterPerson } from '../roster'
import { timesText, useRosterText } from '../roster-text'
import { emailPlan } from './emails'
import { RemoveShiftButton } from './RemoveShiftButton'

interface Props {
  open: boolean
  onClose: () => void
  // What to start with: the shift you clicked or dragged, or the empty place for a new one
  change: Change | null
  roster: Roster
}

// The yellow block for a warning, and for someone you mark sick
const notice = 'rounded-lg bg-amber-100 px-3 py-2 text-amber-900 dark:bg-amber-950 dark:text-amber-200'

// To add, change and delete a shift. Also opens after dragging: nothing is saved until you click Save
export function ShiftDialog({ open, onClose, change, roster }: Props) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        {/* Only exists while the dialog is open, so it always starts with the right values */}
        {change && <ShiftForm change={change} roster={roster} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

interface FormProps {
  change: Change
  roster: Roster
  // After saving or deleting
  onClose: () => void
}

// The header is part of the form too: Draft | Published is in it
function ShiftForm({ change, roster, onClose }: FormProps) {
  const { t } = useTranslation()
  const text = useRosterText()
  const saveShift = useSaveShift()
  const saveException = useSaveException('availability')
  const warnNotSent = useWarnNotSent()
  const { shift, place } = change
  // The shift is over: only the note can change
  const isLocked = shift?.isOver ?? false
  // The same schema as the API uses, so the form shows the same errors before anything is sent
  const form = useForm<ShiftInput>({
    resolver: zodResolver(shiftInputSchema),
    defaultValues: {
      ...place,
      positionId: shift?.position.id ?? lastPosition(place.userId, roster),
      status: shift?.status === 'published' ? 'published' : 'draft',
      notes: shift?.notes ?? '',
    },
  })
  const { errors, isSubmitting, isSubmitted } = form.formState
  const values = useWatch({ control: form.control }) as ShiftInput

  // A shift keeps its position when that is removed, so it is still in the list
  const positions =
    shift && !roster.positions.some((position) => position.id === shift.position.id)
      ? [...roster.positions, shift.position]
      : roster.positions
  // The same for someone who left
  const people = roster.people.filter((person) => !person.hasLeft || person.id === shift?.person.id)
  const nameOf = (userId: string) => roster.people.find((person) => person.id === userId)?.name ?? ''

  // You can pick a date in another week. Then the shifts of that week count for the warnings
  const week = weekOf(values.date)
  const { data: shifts = [] } = useQuery(shiftsQuery(week[0]!, week[6]!))
  const problems = warningsOf(values, { ...roster, shifts }, shift)
  // First the people who can work then, below them the others. Both in the order of the rows
  const canWork = people.filter((person) =>
    isAvailable({ ...values, userId: person.id }, { ...roster, shifts }, shift?.id),
  )
  const cannotWork = people.filter((person) => !canWork.includes(person))
  // Only counts when you save. Not when they are already sick that day: change that on the Availability page
  const [markSick, setMarkSick] = useState(false)
  const canMarkSick = shift !== undefined && !isLocked && !shift.isSick
  // Who gets an email when you save, and if the box starts ticked. Once you click the box, your choice counts
  const email = emailPlan(shift, values, markSick)
  const [emailChoice, setEmailChoice] = useState<boolean | null>(null)
  const sendsEmail = !isLocked && email.to.length > 0 && (emailChoice ?? email.byDefault)

  // Checks again after every change, but only when you already tried to save
  function setField<K extends keyof ShiftInput>(field: K, value: ShiftInput[K]) {
    form.setValue(field, value as never, { shouldValidate: isSubmitted })
  }

  function changePerson(userId: string) {
    setField('userId', userId)

    if (values.positionId === '') setField('positionId', lastPosition(userId, roster))
  }

  // Empty is the most common mistake, and it has a clearer text
  function errorOf(field: 'userId' | 'positionId' | 'startTime' | 'endTime') {
    if (!errors[field]) return undefined

    if (values[field] === '') return t('validation.required')

    return values.startTime === values.endTime ? t('hours.sameTime') : errors[field].message
  }

  async function save(input: ShiftInput) {
    try {
      const saved = await saveShift.mutateAsync({ ...input, id: shift?.id, emailTo: sendsEmail ? email.to : [] })

      // An exception for that one day, like on the Availability page. Sick for more days: add it there
      if (markSick && shift) {
        await saveException.mutateAsync({
          ownerId: shift.person.id,
          startDate: shift.date,
          endDate: shift.date,
          startTime: null,
          endTime: null,
          reason: 'sick',
        })
      }

      toast.success(
        markSick && shift
          ? t('roster.markSick.done', { name: shift.person.name, day: formatDay(shift.date) })
          : t('roster.saved', { name: nameOf(input.userId) }),
      )
      warnNotSent(saved)
      onClose()
    } catch (error) {
      form.setError('root', { message: errorMessage(error) })
    }
  }

  return (
    // noValidate: let our own checks show the errors, not the browser's popups
    <form noValidate onSubmit={form.handleSubmit(save)} className="flex flex-col gap-4">
      {/* A band in the color of the sidebar, a bit darker than the dialog, from edge to edge (-m: over the padding
          of the dialog). So the top with the choices and icons stands apart from the fields */}
      <DialogHeader className="-mx-4 -mt-4 min-h-7 flex-row items-center gap-3 rounded-t-xl border-b bg-sidebar px-4 py-3">
        <DialogTitle className="flex-1">{shift ? t('roster.edit.title') : t('roster.add.title')}</DialogTitle>
        {/* Both words, so you see what the other choice is. Once the staff can see it, it stays that way */}
        {shift?.status !== 'published' && (
          <Segmented<ShiftInput['status']>
            aria-label={t('roster.status')}
            value={values.status}
            options={[
              { value: 'draft', label: t('roster.draft') },
              { value: 'published', label: t('roster.published') },
            ]}
            onChange={(status) => setField('status', status)}
          />
        )}
        {/* Only icons: you seldom need them, and their name shows when you point at them */}
        {shift && !isLocked && (
          <div className="flex items-center">
            {canMarkSick && (
              <IconButton
                label={markSick ? t('roster.markSick.undo') : t('roster.markSick.button')}
                onClick={() => setMarkSick(!markSick)}
              >
                {markSick ? <Undo2 /> : <Thermometer />}
              </IconButton>
            )}
            <RemoveShiftButton shift={shift} onRemoved={onClose} />
          </div>
        )}
      </DialogHeader>

      <FieldGroup>
        {markSick && shift && (
          <p className={cn(notice, 'flex gap-2')}>
            <Thermometer aria-hidden className="mt-0.5 size-4 shrink-0" />
            {/* Picked someone else already? Then the shift goes to them */}
            {t(values.userId === shift.person.id ? 'roster.markSick.staysWith' : 'roster.markSick.will', {
              name: shift.person.name,
              day: formatDay(shift.date),
            })}
          </p>
        )}

        {/* At the top: you see it first, before you save. E.g. the bar is closed, or two shifts overlap */}
        {problems.length > 0 && (
          <ul aria-label={t('roster.warning')} className={cn(notice, 'flex flex-col gap-1')}>
            {problems.map((problem) => (
              <li key={problem.kind} className="flex gap-2">
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                {text.problem(problem, nameOf(values.userId))}
              </li>
            ))}
          </ul>
        )}

        {isLocked && shift ? (
          <div className="flex flex-col gap-1">
            <p className="font-medium">
              {[shift.person.name, shift.position.name, formatDay(shift.date), timesText(shift)].join(' · ')}
            </p>
            <p className="text-muted-foreground">{t('roster.edit.over')}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Field className="col-span-2" data-invalid={errors.userId !== undefined}>
                <FieldLabel htmlFor="shift-person">{t('roster.form.person')}</FieldLabel>
                <Select value={values.userId} onValueChange={(id) => id && changePerson(id)}>
                  <SelectTrigger id="shift-person" className="w-full" aria-invalid={errors.userId !== undefined}>
                    <SelectValue>
                      {nameOf(values.userId) || <span className="text-muted-foreground">{t('roster.form.pick')}</span>}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false} className="max-h-64">
                    {canWork.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>{t('roster.form.available')}</SelectLabel>
                        {canWork.map((person) => (
                          <PersonOption key={person.id} person={person} canWork />
                        ))}
                      </SelectGroup>
                    )}
                    {canWork.length > 0 && cannotWork.length > 0 && <SelectSeparator />}
                    {cannotWork.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>{t('roster.form.unavailable')}</SelectLabel>
                        {cannotWork.map((person) => (
                          <PersonOption key={person.id} person={person} canWork={false} />
                        ))}
                      </SelectGroup>
                    )}
                  </SelectContent>
                </Select>
                {errors.userId && <FieldError>{errorOf('userId')}</FieldError>}
              </Field>
              <Field data-invalid={errors.positionId !== undefined}>
                <FieldLabel htmlFor="shift-position">{t('roster.form.position')}</FieldLabel>
                <Select value={values.positionId} onValueChange={(id) => id && setField('positionId', id)}>
                  <SelectTrigger id="shift-position" className="w-full" aria-invalid={errors.positionId !== undefined}>
                    <SelectValue>
                      {positions.find((position) => position.id === values.positionId)?.name ?? (
                        <span className="text-muted-foreground">{t('roster.form.pick')}</span>
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false} className="max-h-64">
                    {positions.map((position) => (
                      <SelectItem key={position.id} value={position.id}>
                        {position.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.positionId && <FieldError>{errorOf('positionId')}</FieldError>}
              </Field>
            </div>

            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-3 gap-2">
                <Field>
                  <FieldLabel htmlFor="shift-date">{t('roster.form.date')}</FieldLabel>
                  <DatePicker
                    id="shift-date"
                    value={values.date}
                    min={roster.today}
                    onChange={(day) => setField('date', day)}
                  />
                </Field>
                <TimeSelect
                  label={t('roster.form.start')}
                  value={values.startTime}
                  invalid={errors.startTime !== undefined}
                  onChange={(time) => setField('startTime', time)}
                />
                <EndTimeSelect
                  label={t('roster.form.end')}
                  value={values.endTime}
                  startTime={values.startTime}
                  invalid={errors.endTime !== undefined}
                  onChange={(time) => setField('endTime', time)}
                />
              </div>
              {(errors.startTime ?? errors.endTime) && (
                <FieldError>{errorOf('startTime') ?? errorOf('endTime')}</FieldError>
              )}
            </div>
          </>
        )}

        <Field>
          <FieldLabel htmlFor="shift-notes">{t('roster.form.notes')}</FieldLabel>
          <Input
            {...form.register('notes')}
            id="shift-notes"
            autoComplete="off"
            placeholder={t('roster.form.notesExample')}
          />
        </Field>

        {/* Only when the staff can see it. A shift that is over gets no email */}
        {!isLocked && email.to.length > 0 && (
          <EmailCheckbox
            id="shift-email"
            label={t('roster.email.to', { names: formatList(email.to.map(nameOf)) })}
            checked={sendsEmail}
            onChange={setEmailChoice}
          />
        )}

        {errors.root && <FieldError>{errors.root.message}</FieldError>}
      </FieldGroup>

      {/* mt-2: a bit more room above the buttons than below the header */}
      <DialogFooter className="mt-2">
        <DialogClose render={<Button type="button" variant="outline" />}>{t('common.cancel')}</DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {t('common.save')}
        </Button>
      </DialogFooter>
    </form>
  )
}

// One person in the Person list. The dot says if they can work then: green yes, red no. The group says the same
function PersonOption({ person, canWork }: { person: RosterPerson; canWork: boolean }) {
  return (
    <SelectItem value={person.id} className={cn(!canWork && 'text-muted-foreground')}>
      <StatusDot ok={canWork} className="self-center" />
      {person.name}
    </SelectItem>
  )
}
