import { useState, type ReactElement } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { positionInputSchema, type Position, type PositionColor, type PositionInput } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ApiError, errorMessage } from '@/lib/api'
import { useSavePosition } from './api'
import { ColorPicker } from './ColorPicker'

interface Props {
  // The position you change. Without it, you add a new one
  position?: Position
  // The color a new position starts with
  newColor?: PositionColor
  // The button that opens the dialog
  trigger: ReactElement
}

export function PositionDialog({ position, newColor = 'blue', trigger }: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{position ? t('positions.edit.title') : t('positions.add.title')}</DialogTitle>
        </DialogHeader>
        {/* Only exists while the dialog is open, so it always starts with the right values */}
        <PositionForm
          id={position?.id}
          start={{ name: position?.name ?? '', color: position?.color ?? newColor }}
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function PositionForm({ id, start, onSaved }: { id?: string; start: PositionInput; onSaved: () => void }) {
  const { t } = useTranslation()
  const savePosition = useSavePosition()
  // The same schema as the API uses, so the form shows the same errors before anything is sent
  const form = useForm({ resolver: zodResolver(positionInputSchema), defaultValues: start })

  async function save(values: PositionInput) {
    try {
      const { name } = await savePosition.mutateAsync({ id, ...values })
      toast.success(id ? t('positions.edit.done', { name }) : t('positions.add.done', { name }))
      onSaved()
    } catch (error) {
      // 409 = there is already a position with this name: show that at the name
      const field = error instanceof ApiError && error.status === 409 ? 'name' : 'root'
      form.setError(field, { message: errorMessage(error) })
    }
  }

  return (
    // noValidate: let our own checks show the errors, not the browser's popups
    <form noValidate onSubmit={form.handleSubmit(save)} className="flex flex-col gap-6">
      <FieldGroup>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="position-name">{t('positions.name')}</FieldLabel>
              <Input {...field} id="position-name" autoComplete="off" aria-invalid={fieldState.invalid} />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="color"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel id="position-color">{t('positions.color')}</FieldLabel>
              <ColorPicker labelId="position-color" value={field.value} onChange={field.onChange} />
            </Field>
          )}
        />
        {form.formState.errors.root && <FieldError>{form.formState.errors.root.message}</FieldError>}
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{t('common.cancel')}</DialogClose>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('common.save')}
        </Button>
      </DialogFooter>
    </form>
  )
}
