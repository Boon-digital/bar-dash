import { useState } from 'react'
import { Check, Send } from 'lucide-react'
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
import { usePublishShifts } from './api'
import { EmailCheckbox, useWarnNotSent } from './dialog/EmailCheckbox'
import type { Roster } from './roster'

// Publishes all drafts of the week you see, also from the Day view (decisions 174-176). The number says how many
// are left. Nothing left: grey, and you can't click it
export function PublishButton({ roster }: { roster: Roster }) {
  const { t } = useTranslation()
  const publishShifts = usePublishShifts()
  const warnNotSent = useWarnNotSent()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState(true)
  const drafts = roster.shifts.filter((shift) => shift.status === 'draft')
  const people = new Set(drafts.map((shift) => shift.person.id)).size
  const week = weekNumber(roster.days[0]!)

  function start() {
    setEmail(true)
    setOpen(true)
  }

  async function publish() {
    try {
      const result = await publishShifts.mutateAsync({ from: roster.days[0]!, to: roster.days[6]!, email })
      toast.success(t('roster.publish.done', { number: week }))
      warnNotSent(result)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  if (drafts.length === 0) {
    return (
      <Button variant="outline" disabled>
        <Check />
        {t('roster.published')}
      </Button>
    )
  }

  return (
    <>
      <Button onClick={start}>
        <Send />
        {t('roster.publish.button', { count: drafts.length })}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('roster.publish.title', { number: week })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('roster.publish.summary', {
                shifts: t('roster.publish.shifts', { count: drafts.length }),
                people: t('roster.people', { count: people }),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <EmailCheckbox
            id="publish-email"
            label={t('roster.publish.email', { count: people })}
            checked={email}
            onChange={setEmail}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void publish()}>{t('roster.publish.confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
