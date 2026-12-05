import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Info, TriangleAlert } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { shiftInputSchema, type ShiftInput } from '@bardash/shared'
import { DatePicker } from '@/components/form/DatePicker'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { EndTimeSelect, TimeSelect } from '@/features/hours/TimeSelect'
import { errorMessage } from '@/lib/api'
import { formatDay } from '@/lib/format'
import { shiftsQuery, useSaveShift } from './api'
import type { Change } from './change'
import { weekOf } from './dates'
import { RemoveShiftButton } from './RemoveShiftButton'
import { findProblems, isOver, isSick, lastPosition, placeOf, type Roster } from './roster'
import { timesText, useRosterText } from './roster-text'

interface Props {
  open: boolean
  onClose: () => void
  // What to start with: the shift you clicked or dragged, or the empty place for a new one
  change: Change | null
  roster: Roster
}

// To add, change and delete a shift. Also opens after dragging: nothing is saved until you click Save
export function ShiftDialog({ open, onClose, change, roster }: Props) {
  const { t } = useTranslation()
  const shift = change?.shift
  const isLocked = shift !== undefined && isOver(shift, roster.now)

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader className="min-h-7 flex-row items-center justify-between">
          <DialogTitle>{shift ? t('roster.edit.title') : t('roster.add.title')}</DialogTitle>
          {shift && !isLocked && <RemoveShiftButton shift={shift} onRemoved={onClose} />}
        </DialogHeader>
        {/* Only exists while the dialog is open, so it always starts with the right values */}
        {change && <ShiftForm change={change} roster={roster} isLocked={isLocked} onSaved={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

interface FormProps {
  change: Change
  roster: Roster
  // The shift is over: only the note can change
  isLocked: boolean
  onSaved: () => void
}

function ShiftForm({ change, roster, isLocked, onSaved }: FormProps) {
  const { t } = useTranslation()
  const text = useRosterText()
  const saveShift = useSaveShift()
  const { shift, place, isDragged } = change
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
  const problems =
    isLocked || isSick(values, roster.people) ? [] : findProblems(values, { ...roster, shifts }, shift?.id)
  const changes = shift && isDragged ? text.changes(placeOf(shift), values, nameOf) : ''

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
      await saveShift.mutateAsync({ ...input, id: shift?.id })
      toast.success(t('roster.saved', { name: nameOf(input.userId) }))
      onSaved()
    } catch (error) {
      form.setError('root', { message: errorMessage(error) })
    }
  }

  return (
    // noValidate: let our own checks show the errors, not the browser's popups
    <form noValidate onSubmit={form.handleSubmit(save)} className="flex flex-col gap-6">
      <FieldGroup>
        {changes && (
          <p className="flex gap-2 rounded-lg bg-muted px-3 py-2">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t('roster.edit.changed', { changes })}
          </p>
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
                    {people.map((person) => (
                      <SelectItem key={person.id} value={person.id}>
                        {person.name}
                      </SelectItem>
                    ))}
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

        {problems.length > 0 && (
          <ul
            aria-label={t('roster.warning')}
            className="flex flex-col gap-1 rounded-lg bg-amber-100 px-3 py-2 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
          >
            {problems.map((problem) => (
              <li key={problem.kind} className="flex gap-2">
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                {text.problem(problem, nameOf(values.userId))}
              </li>
            ))}
          </ul>
        )}
        {errors.root && <FieldError>{errors.root.message}</FieldError>}
      </FieldGroup>

      <DialogFooter className="sm:items-center">
        {/* Once the staff can see it, it stays that way */}
        {shift?.status !== 'published' && (
          <Label className="cursor-pointer sm:mr-auto">
            <Switch
              checked={values.status === 'draft'}
              onCheckedChange={(isDraft) => setField('status', isDraft ? 'draft' : 'published')}
            />
            {t('roster.draft')}
          </Label>
        )}
        <DialogClose render={<Button type="button" variant="outline" />}>{t('common.cancel')}</DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {t('common.save')}
        </Button>
      </DialogFooter>
    </form>
  )
}
