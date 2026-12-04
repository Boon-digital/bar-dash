import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { Position } from '@bardash/shared'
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
import { useRemovePosition } from './api'

interface Props {
  position: Position
  disabled: boolean
  onRemoved: () => void
}

// In the dialog of a position. Asks first
export function RemovePositionButton({ position, disabled, onRemoved }: Props) {
  const { t } = useTranslation()
  const removePosition = useRemovePosition()
  const { name } = position

  async function remove() {
    try {
      await removePosition.mutateAsync(position.id)
      toast.success(t('positions.remove.done', { name }))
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
          <Button variant="destructive" disabled={disabled} className="sm:mr-auto" />
        }
      >
        <Trash2 />
        {t('positions.remove.button')}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('positions.remove.title', { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t('positions.remove.description')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => void remove()}>
            {t('positions.remove.button')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
