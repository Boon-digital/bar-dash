import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, ChevronLeft, ChevronRight, Plus, SquareChartGantt } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { User } from '@bardash/shared'
import { DatePicker } from '@/components/form/DatePicker'
import { Segmented } from '@/components/form/Segmented'
import { PageHeader } from '@/components/layout/PageHeader'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { companyQuery } from '@/features/company/api'
import { formatDay, formatPeriod } from '@/lib/format'
import type { Change } from './change'
import { addDays, weekNumber, weekOf } from './dates'
import { DayView } from './DayView'
import { useRosterText } from './roster-text'
import { ShiftDialog } from './ShiftDialog'
import { useRoster } from './use-roster'
import { WeekView } from './WeekView'
import { useZoom, zooms } from './zoom'

export type RosterView = 'week' | 'day'

interface Props {
  currentUser: User
  view: RosterView
  // Without a date it is today
  date?: string
  // Both are in the address, so reloading and the Back button work
  onNavigate: (next: { view: RosterView; date?: string }) => void
}

// Who works when. Managers plan here, the staff only see what is published
export function RosterPage(props: Props) {
  const { t } = useTranslation()
  // First the timezone: without it we don't know which day it is at the bar
  const company = useQuery(companyQuery)

  if (company.data) return <LoadedRosterPage {...props} timezone={company.data.timezone} />

  return (
    <>
      <PageHeader title={t('menu.roster')} />
      {company.isError ? (
        <ErrorState title={t('roster.loadFailed')} error={company.error} onRetry={() => void company.refetch()} />
      ) : (
        <RosterSkeleton />
      )}
    </>
  )
}

function LoadedRosterPage({ currentUser, view, date, onNavigate, timezone }: Props & { timezone: string }) {
  const { t } = useTranslation()
  const text = useRosterText()
  const { roster, error, retry, moveRow } = useRoster(currentUser, timezone, date)
  // Stays the same while the dialog closes, so it does not become empty for a moment
  const [change, setChange] = useState<Change | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [zoom, setZoom] = useZoom()

  function openDialog(next: Change) {
    setChange(next)
    setIsOpen(true)
  }

  function addShift() {
    if (!roster) return

    const firstDay =
      view === 'day' ? (date ?? roster.today) : roster.days.includes(roster.today) ? roster.today : roster.days[0]!
    // You can't plan in the past
    const day = firstDay < roster.today ? roster.today : firstDay
    openDialog({ place: { userId: '', date: day, startTime: '', endTime: '' }, isDragged: false })
  }

  const viewProps = roster && {
    roster,
    currentUserId: currentUser.id,
    change: isOpen ? change : null,
    onChange: openDialog,
    onMoveRow: moveRow,
  }
  const day = date ?? roster?.today

  return (
    <Tabs value={view} onValueChange={(next: RosterView) => onNavigate({ view: next, date })} className="gap-0">
      <PageHeader
        title={t('menu.roster')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <TabsList>
              <TabsTrigger value="week" className="px-2.5">
                <CalendarDays />
                {t('roster.week')}
              </TabsTrigger>
              <TabsTrigger value="day" className="px-2.5">
                <SquareChartGantt />
                {t('roster.day')}
              </TabsTrigger>
            </TabsList>
            {roster?.canManage && (
              <Button onClick={addShift}>
                <Plus />
                {t('roster.add.button')}
              </Button>
            )}
          </div>
        }
      />
      {day && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <DateNavigation view={view} day={day} onChange={(next) => onNavigate({ view, date: next })} />
          {view === 'day' && (
            <Segmented
              aria-label={t('roster.zoom')}
              value={zoom}
              options={zooms.map((option) => ({ value: option, label: text.hours(option) }))}
              onChange={setZoom}
            />
          )}
        </div>
      )}
      <div className="mt-4">
        {error ? (
          <ErrorState title={t('roster.loadFailed')} error={error} onRetry={retry} />
        ) : !viewProps || !day ? (
          <RosterSkeleton />
        ) : (
          <>
            <TabsContent value="week">
              <WeekView {...viewProps} onOpenDay={(next) => onNavigate({ view: 'day', date: next })} />
            </TabsContent>
            <TabsContent value="day">
              <DayView {...viewProps} day={day} zoom={zoom} />
            </TabsContent>
            <ShiftDialog open={isOpen} onClose={() => setIsOpen(false)} change={change} roster={viewProps.roster} />
          </>
        )}
      </div>
    </Tabs>
  )
}

function RosterSkeleton() {
  const { t } = useTranslation()

  return <Skeleton className="h-96" aria-busy="true" aria-label={t('roster.loading')} />
}

interface DateNavigationProps {
  view: RosterView
  day: string
  onChange: (day: string) => void
}

// One week or one day back and forward, or pick a date
function DateNavigation({ view, day, onChange }: DateNavigationProps) {
  const { t } = useTranslation()
  const step = view === 'week' ? 7 : 1
  const days = weekOf(day)
  const text =
    view === 'week'
      ? `${t('roster.weekNumber', { number: weekNumber(day) })} · ${formatPeriod(days[0]!, days[6]!)}`
      : formatDay(day)

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="icon"
        aria-label={t(view === 'week' ? 'roster.previousWeek' : 'roster.previousDay')}
        onClick={() => onChange(addDays(day, -step))}
      >
        <ChevronLeft />
      </Button>
      <div className="w-60">
        <DatePicker
          id="roster-date"
          aria-label={`${t('roster.pickDate')}: ${text}`}
          value={day}
          text={text}
          week={view === 'week' ? { start: days[0]!, end: days[6]! } : undefined}
          onChange={onChange}
        />
      </div>
      <Button
        variant="outline"
        size="icon"
        aria-label={t(view === 'week' ? 'roster.nextWeek' : 'roster.nextDay')}
        onClick={() => onChange(addDays(day, step))}
      >
        <ChevronRight />
      </Button>
    </div>
  )
}
