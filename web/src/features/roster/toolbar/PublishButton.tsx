import { useState } from 'react'
import { Lock, LockOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { weekNumber } from '@bardash/shared'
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
import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/api'
import { usePublishWeek } from '../api'
import { countPeople, type Roster } from '../roster'
import { DoneButton } from './DoneButton'

export function PublishButton({ roster }: { roster: Roster }) {
  const { t } = useTranslation()
  const publishWeek = usePublishWeek()
  const [open, setOpen] = useState(false)
  const week = weekNumber(roster.days[0]!)

  async function publish() {
    try {
      await publishWeek.mutateAsync(roster.days[0]!)
      toast.success(t('roster.publish.done', { number: week }))
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  if (roster.weekStatus?.isPublished) {
    return (
      <DoneButton>
        <Lock />
        {t('roster.published')}
      </DoneButton>
    )
  }

  return (
    <>
      {/* You can't undo it, so not for an empty week */}
      <Button disabled={!roster.weekStatus || roster.shifts.length === 0} onClick={() => setOpen(true)}>
        <LockOpen />
        {t('roster.publish.button')}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('roster.publish.title', { number: week })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('roster.publish.summary', {
                shifts: t('roster.publish.shifts', { count: roster.shifts.length }),
                people: t('roster.people', { count: countPeople(roster.shifts) }),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void publish()}>{t('roster.publish.confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
