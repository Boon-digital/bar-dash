import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Copy } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { addDays, weekNumber, type DraftInput, type Shift } from '@bardash/shared'
import { ErrorState } from '@/components/states/ErrorState'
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
import { formatDay } from '@/lib/format'
import { shiftsQuery, useAddDrafts } from '../api'
import type { Roster } from '../roster'
import { timesText, useRosterText } from '../roster-text'
import { planCopy, type CopyPlan, type SkipReason } from './copy-week'

// Copies the shifts of the week before to the week you see, as drafts (decisions 186-191). The dialog first says
// how many will be copied, and which ones won't and why, so you can plan those yourself
export function CopyWeekButton({ roster }: { roster: Roster }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const lastMonday = addDays(roster.days[0]!, -7)
  // Only loaded when you open the dialog
  const lastWeek = useQuery({ ...shiftsQuery(lastMonday, addDays(lastMonday, 6)), enabled: open })
  const addDrafts = useAddDrafts()
  const [from, to] = [weekNumber(lastMonday), weekNumber(roster.days[0]!)]
  const plan = lastWeek.data && planCopy(lastWeek.data, roster)

  async function copy(copies: DraftInput[]) {
    try {
      const { added } = await addDrafts.mutateAsync(copies)
      toast.success(t('roster.copyWeek.done', { count: added, number: to }))
      setOpen(false)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Copy />
        {t('roster.copyWeek.button')}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('roster.copyWeek.title', { from, to })}</AlertDialogTitle>
            {plan && (
              <AlertDialogDescription>
                {plan.copies.length + plan.skipped.length === 0
                  ? t('roster.copyWeek.empty', { number: from })
                  : t('roster.copyWeek.willCopy', { count: plan.copies.length })}
              </AlertDialogDescription>
            )}
          </AlertDialogHeader>
          {lastWeek.isError ? (
            <ErrorState
              title={t('roster.copyWeek.loadFailed', { number: from })}
              error={lastWeek.error}
              onRetry={() => void lastWeek.refetch()}
            />
          ) : !plan ? (
            <p className="text-sm text-muted-foreground">{t('roster.copyWeek.loading', { number: from })}</p>
          ) : (
            plan.skipped.length > 0 && <SkippedList skipped={plan.skipped} />
          )}
          <AlertDialogFooter>
            {plan && plan.copies.length > 0 ? (
              <>
                <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                <AlertDialogAction disabled={addDrafts.isPending} onClick={() => void copy(plan.copies)}>
                  {t('roster.copyWeek.confirm', { count: plan.copies.length })}
                </AlertDialogAction>
              </>
            ) : (
              <AlertDialogCancel>{t('common.close')}</AlertDialogCancel>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

// "Lisa · Fri 11 Dec · 17:00–23:00", and below it why it is not copied
function SkippedList({ skipped }: Pick<CopyPlan, 'skipped'>) {
  const { t } = useTranslation()
  const text = useRosterText()

  function reasonText(reason: SkipReason, { person, position }: Shift) {
    switch (reason.kind) {
      case 'over':
        return t('roster.copyWeek.over')
      case 'positionRemoved':
        return t('roster.copyWeek.positionRemoved', { position: position.name })
      default:
        return text.problem(reason, person.name)
    }
  }

  return (
    <div className="grid gap-2 text-sm">
      <p>{t('roster.copyWeek.skipped', { count: skipped.length })}</p>
      {/* A long list scrolls, so the buttons stay in view */}
      <ul className="grid max-h-64 gap-2 overflow-y-auto">
        {skipped.map(({ shift, reason }) => (
          <li key={shift.id}>
            <p className="font-medium">{[shift.person.name, formatDay(shift.date), timesText(shift)].join(' · ')}</p>
            <p className="text-muted-foreground">{reasonText(reason, shift)}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
