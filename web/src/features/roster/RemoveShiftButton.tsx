import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { Shift } from '@bardash/shared'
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
import { IconButton } from '@/components/form/IconButton'
import { errorMessage } from '@/lib/api'
import { formatDay } from '@/lib/format'
import { useRemoveShift } from './api'
import { timesText } from './roster-text'

// The bin in the dialog of a shift. Asks first
export function RemoveShiftButton({ shift, onRemoved }: { shift: Shift; onRemoved: () => void }) {
  const { t } = useTranslation()
  const removeShift = useRemoveShift()
  const [open, setOpen] = useState(false)
  const description = [shift.person.name, formatDay(shift.date), timesText(shift)].join(', ')

  async function remove() {
    try {
      await removeShift.mutateAsync(shift.id)
      toast.success(t('roster.remove.done', { name: shift.person.name }))
      onRemoved()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <>
      <IconButton label={t('roster.remove.button')} onClick={() => setOpen(true)}>
        <Trash2 />
      </IconButton>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('roster.remove.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(shift.status === 'draft' ? 'roster.remove.draft' : 'roster.remove.published', { shift: description })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => void remove()}>
              {t('roster.remove.button')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
