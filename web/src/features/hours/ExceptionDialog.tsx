import type { ReactElement } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import {
  availabilityExceptionInputSchema,
  openingExceptionInputSchema,
  staffReasons,
  type Hours,
  type HoursException,
  type HoursOwner,
} from '@bardash/shared'
import { DatePicker } from '@/components/form/DatePicker'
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ApiError, errorMessage } from '@/lib/api'
import { useSaveException } from './api'
import { exceptionHours, isSameTime, normalHours, suggestHours, weekdayOf, type HoursKind } from './hours'
import { formatDates, useHoursText, useReasonText } from './hours-text'
import { HoursFields } from './HoursFields'
import { RemoveExceptionButton } from './RemoveExceptionButton'

// Whose exception it is: the API has that in the URL
const ownerSchema = z.object({ ownerId: z.string().min(1) })
const formSchemas = {
  openingHours: openingExceptionInputSchema.and(ownerSchema),
  availability: availabilityExceptionInputSchema.and(ownerSchema),
}
type FormValues = z.infer<typeof formSchemas.availability>

interface FormProps {
  kind: HoursKind
  owners: HoursOwner[]
  exception?: HoursException
  today: string
}

interface Props extends FormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger?: ReactElement
}

export function ExceptionDialog({ open, onOpenChange, trigger, ...formProps }: Props) {
  const { t } = useTranslation()
  const onlyOwner = formProps.owners.length === 1 ? formProps.owners[0] : undefined

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{formProps.exception ? t('exceptions.edit') : t('exceptions.add.title')}</DialogTitle>
          {onlyOwner && <DialogDescription>{onlyOwner.name}</DialogDescription>}
        </DialogHeader>
        {/* Mounted only while open, so it starts with the right values */}
        <ExceptionForm {...formProps} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function ExceptionForm({ kind, owners, exception, today, onDone }: FormProps & { onDone: () => void }) {
  const { t } = useTranslation()
  const hoursText = useHoursText(kind)
  const reasonText = useReasonText()
  const saveException = useSaveException(kind)
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchemas[kind]),
    defaultValues: {
      ownerId: owners.length === 1 ? owners[0]!.id : '',
      ...(exception ?? { startDate: today, endDate: today, startTime: null, endTime: null, reason: '' }),
    },
  })
  const values = useWatch({ control: form.control }) as FormValues
  const { startDate, endDate, reason } = values
  const owner = owners.find((other) => other.id === values.ownerId)
  const week = owner?.week ?? []
  const hours = exceptionHours(values)
  const weekday = weekdayOf(startDate)
  // One that has started may keep its start
  const firstDay = exception && exception.startDate < today ? exception.startDate : today

  function changeStart(day: string) {
    // Until follows From while it is one day, and never goes before it
    if (endDate === startDate || endDate < day) form.setValue('endDate', day)

    form.setValue('startDate', day)
  }

  function changeHours(next: Hours | null) {
    form.setValue('startTime', next?.startTime ?? null)
    form.setValue('endTime', next?.endTime ?? null)
  }

  async function save(values: FormValues) {
    try {
      await saveException.mutateAsync({ ...values, id: exception?.id })
      toast.success(t('exceptions.saved', { dates: formatDates(values) }))
      onDone()
    } catch (error) {
      form.setError('root', { message: saveError(error) })
    }
  }

  function saveError(error: unknown) {
    if (!(error instanceof ApiError) || error.code !== 'EXCEPTION_CLASH') return errorMessage(error)

    const other = error.details as HoursException
    const description = [formatDates(other), hoursText(exceptionHours(other)), reasonText(other.reason)]
      .filter(Boolean)
      .join(' · ')

    return t('exceptions.clash', { other: description })
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(save)} className="flex flex-col gap-6">
      <FieldGroup>
        {owners.length > 1 && (
          <Field data-invalid={form.formState.errors.ownerId !== undefined}>
            <FieldLabel htmlFor="exception-owner">{t(`${kind}.owner`)}</FieldLabel>
            <Select
              value={values.ownerId}
              onValueChange={(id) => form.setValue('ownerId', id ?? '', { shouldValidate: true })}
            >
              <SelectTrigger
                id="exception-owner"
                className="w-full"
                aria-invalid={form.formState.errors.ownerId !== undefined}
              >
                <SelectValue>
                  {owner?.name ?? <span className="text-muted-foreground">{t('exceptions.pickOwner')}</span>}
                </SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} className="max-h-64">
                {owners.map((other) => (
                  <SelectItem key={other.id} value={other.id}>
                    {other.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.ownerId && <FieldError>{t('exceptions.pickOwner')}</FieldError>}
          </Field>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Field>
            <FieldLabel htmlFor="exception-from">{t('exceptions.from')}</FieldLabel>
            <DatePicker id="exception-from" value={startDate} min={firstDay} onChange={changeStart} />
          </Field>
          <Field>
            <FieldLabel htmlFor="exception-until">{t('exceptions.until')}</FieldLabel>
            <DatePicker
              id="exception-until"
              value={endDate}
              min={startDate > today ? startDate : today}
              onChange={(day) => form.setValue('endDate', day)}
            />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="exception-hours">{t('exceptions.hours')}</FieldLabel>
          <HoursFields
            kind={kind}
            id="exception-hours"
            label={t('exceptions.hours')}
            value={hours}
            suggestion={suggestHours(kind, week, weekday)}
            onChange={changeHours}
          />
          {owner && startDate === endDate && (
            <FieldDescription>
              {t('exceptions.normally', { hours: hoursText(normalHours(week, weekday)) })}
            </FieldDescription>
          )}
        </Field>

        <Field>
          <FieldLabel htmlFor="exception-reason">{t('exceptions.reason')}</FieldLabel>
          {kind === 'openingHours' ? (
            <Input
              {...form.register('reason')}
              id="exception-reason"
              autoComplete="off"
              placeholder={t('exceptions.reasonExample')}
            />
          ) : (
            <Select value={reason} onValueChange={(next) => form.setValue('reason', next ?? '')}>
              <SelectTrigger id="exception-reason" className="w-full">
                <SelectValue>{reasonText(reason) || t('exceptions.noReason')}</SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {['', ...staffReasons].map((other) => (
                  <SelectItem key={other} value={other}>
                    {reasonText(other) || t('exceptions.noReason')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
        {form.formState.errors.root && <FieldError>{form.formState.errors.root.message}</FieldError>}
      </FieldGroup>

      <DialogFooter>
        {exception && (
          <RemoveExceptionButton kind={kind} ownerId={values.ownerId} exception={exception} onRemoved={onDone} />
        )}
        <DialogClose render={<Button type="button" variant="outline" />}>{t('common.cancel')}</DialogClose>
        <Button type="submit" disabled={form.formState.isSubmitting || isSameTime(kind, hours)}>
          {t('common.save')}
        </Button>
      </DialogFooter>
    </form>
  )
}
