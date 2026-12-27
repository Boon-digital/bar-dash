import { useState } from 'react'
import { Mail, MailCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { weekNumber, type WeekUpdate } from '@bardash/shared'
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
import { useSendUpdates } from '../api'
import type { Roster } from '../roster'
import { useRosterText } from '../roster-text'
import { DoneButton } from './DoneButton'

// The only place that emails the roster. Disabled before Publish, and "Up to date" when everyone knows their week
export function SendUpdatesButton({ roster }: { roster: Roster }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const monday = roster.days[0]!
  const isPublished = roster.weekStatus?.isPublished ?? false
  const updates = roster.weekStatus?.updates ?? []
  const sendUpdates = useSendUpdates()

  async function send() {
    try {
      const { sent } = await sendUpdates.mutateAsync(monday)
      toast.success(t('roster.updates.done', { count: sent }))
      setOpen(false)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <>
      {isPublished && updates.length === 0 ? (
        <DoneButton>
          <MailCheck />
          {t('roster.updates.upToDate')}
        </DoneButton>
      ) : (
        <Button disabled={!isPublished} onClick={() => setOpen(true)}>
          <Mail />
          {t('roster.updates.button', { count: updates.length })}
        </Button>
      )}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('roster.updates.title', { number: weekNumber(monday) })}</AlertDialogTitle>
            <AlertDialogDescription>{t('roster.updates.description')}</AlertDialogDescription>
          </AlertDialogHeader>
          <UpdateList updates={updates} />
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction disabled={sendUpdates.isPending} onClick={() => void send()}>
              {t('roster.updates.confirm', { count: updates.length })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function UpdateList({ updates }: { updates: WeekUpdate[] }) {
  const text = useRosterText()

  return (
    <ul className="grid max-h-64 gap-2 overflow-y-auto text-sm">
      {updates.map(({ person, changes }) => (
        <li key={person.id}>
          <p className="font-medium">{person.name}</p>
          {changes.map((change) => (
            <p key={change.shift.id} className="text-muted-foreground">
              {text.change(change)}
            </p>
          ))}
        </li>
      ))}
    </ul>
  )
}
