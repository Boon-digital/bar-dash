import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface Props {
  open: boolean
  onKeepEditing: () => void
  onDiscard: () => void
}

export function DiscardDialog({ open, onKeepEditing, onDiscard }: Props) {
  const { t } = useTranslation()
  const keepEditing = useRef<HTMLButtonElement>(null)

  return (
    <AlertDialog open={open} onOpenChange={(open) => !open && onKeepEditing()}>
      {/* Keep editing has the focus, so a fast Enter does not lose your work */}
      <AlertDialogContent initialFocus={keepEditing}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('discard.title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('discard.description')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction variant="destructive" onClick={onDiscard}>
            {t('discard.discard')}
          </AlertDialogAction>
          <AlertDialogCancel ref={keepEditing} variant="default">
            {t('discard.keepEditing')}
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
