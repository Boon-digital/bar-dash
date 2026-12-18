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
  DialogDescription,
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
import { RemovePositionButton } from './RemovePositionButton'

interface Props {
  position?: Position
  newColor?: PositionColor
  isLast?: boolean
  trigger: ReactElement
}

export function PositionDialog({ position, newColor = 'blue', isLast = false, trigger }: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{position ? t('positions.edit.title') : t('positions.add.title')}</DialogTitle>
          <DialogDescription>{t('positions.explanation')}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so it starts with the right values */}
        <PositionForm position={position} newColor={newColor} isLast={isLast} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

interface FormProps {
  position?: Position
  newColor: PositionColor
  isLast: boolean
  onDone: () => void
}

function PositionForm({ position, newColor, isLast, onDone }: FormProps) {
  const { t } = useTranslation()
  const savePosition = useSavePosition()
  const form = useForm({
    resolver: zodResolver(positionInputSchema),
    defaultValues: { name: position?.name ?? '', color: position?.color ?? newColor },
  })

  async function save(values: PositionInput) {
    try {
      const { name } = await savePosition.mutateAsync({ id: position?.id, ...values })
      toast.success(position ? t('positions.edit.done', { name }) : t('positions.add.done', { name }))
      onDone()
    } catch (error) {
      // 409 = name already in use
      const field = error instanceof ApiError && error.status === 409 ? 'name' : 'root'
      form.setError(field, { message: errorMessage(error) })
    }
  }

  return (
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
        {isLast && <p className="text-muted-foreground">{t('positions.remove.last')}</p>}
      </FieldGroup>

      <DialogFooter>
        {position && <RemovePositionButton position={position} disabled={isLast} onRemoved={onDone} />}
        <DialogClose render={<Button type="button" variant="outline" />}>{t('common.cancel')}</DialogClose>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('common.save')}
        </Button>
      </DialogFooter>
    </form>
  )
}
