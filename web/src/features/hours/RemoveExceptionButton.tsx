import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { HoursException } from '@bardash/shared'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/api'
import { useRemoveException } from './api'
import type { HoursKind } from './hours'
import { formatDates } from './hours-text'

interface Props {
  kind: HoursKind
  ownerId: string
  exception: HoursException
  onRemoved: () => void
}

// In the dialog of an exception. Asks first
export function RemoveExceptionButton({ kind, ownerId, exception, onRemoved }: Props) {
  const { t } = useTranslation()
  const removeException = useRemoveException(kind)
  const dates = formatDates(exception)

  async function remove() {
    try {
      await removeException.mutateAsync({ ownerId, id: exception.id })
      toast.success(t('exceptions.remove.done', { dates }))
      onRemoved()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          // mr-auto: all the way to the left, away from Save
          <Button variant="destructive" className="sm:mr-auto" />
        }
      >
        <Trash2 />
        {t('exceptions.remove.button')}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('exceptions.remove.title', { dates })}</AlertDialogTitle>
          <AlertDialogDescription>{t('exceptions.remove.description')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => void remove()}>
            {t('exceptions.remove.button')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
