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

// The trash can on a card. Asks first
export function RemovePositionButton({ position, disabled }: { position: Position; disabled: boolean }) {
  const { t } = useTranslation()
  const removePosition = useRemovePosition()
  const { name } = position

  async function remove() {
    try {
      await removePosition.mutateAsync(position.id)
      toast.success(t('positions.remove.done', { name }))
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={disabled}
            aria-label={t('positions.remove.button', { name })}
          />
        }
      >
        <Trash2 />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('positions.remove.title', { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t('positions.remove.description')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => void remove()}>
            {t('positions.remove.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
