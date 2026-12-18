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
import { useRemoveShift } from '../api'
import { EmailCheckbox, useWarnNotSent } from '../EmailCheckbox'
import { timesText } from '../roster-text'

// The bin in the dialog of a shift. Asks first. When the staff could see it, the person can get an email (85)
export function RemoveShiftButton({ shift, onRemoved }: { shift: Shift; onRemoved: () => void }) {
  const { t } = useTranslation()
  const removeShift = useRemoveShift()
  const warnNotSent = useWarnNotSent()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState(true)
  const isPublished = shift.status === 'published'
  const description = [shift.person.name, formatDay(shift.date), timesText(shift)].join(', ')

  async function remove() {
    try {
      const result = await removeShift.mutateAsync({ id: shift.id, email: isPublished && email })
      toast.success(t('roster.remove.done', { name: shift.person.name }))
      warnNotSent(result)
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
              {t(isPublished ? 'roster.remove.published' : 'roster.remove.draft', { shift: description })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {isPublished && (
            <EmailCheckbox
              id="remove-email"
              label={t('roster.email.cancelled', { name: shift.person.name })}
              checked={email}
              onChange={setEmail}
            />
          )}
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
