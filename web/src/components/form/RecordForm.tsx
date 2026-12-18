import { useEffect, type ReactNode } from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'

interface Props<T extends FieldValues, O> {
  form: UseFormReturn<T, unknown, O>
  onSubmit: (values: O) => Promise<void>
  onCancel: () => void
  onDirtyChange: (dirty: boolean) => void
  children: ReactNode
}

export function RecordForm<T extends FieldValues, O>({
  form,
  onSubmit,
  onCancel,
  onDirtyChange,
  children,
}: Props<T, O>) {
  const { t } = useTranslation()
  const isDirty = form.formState.isDirty

  useEffect(() => {
    onDirtyChange(isDirty)

    return () => onDirtyChange(false)
  }, [isDirty, onDirtyChange])

  async function submit(values: O) {
    try {
      await onSubmit(values)
    } catch (error) {
      form.setError('root', { message: errorMessage(error) })
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>

      <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
        {form.formState.errors.root && (
          <FieldError className="mr-auto">{form.formState.errors.root.message}</FieldError>
        )}
        <Button type="button" variant="outline" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  )
}
