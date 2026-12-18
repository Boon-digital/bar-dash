import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { hoursOn } from '@/features/hours/hours'
import { formatWeekday } from '@/lib/format'
import { cn } from '@/lib/utils'
import { dragTo, type Change, type ViewProps } from '../change'
import { countHours, countPeople, placeOf, positionsToCount, type RosterShift } from '../roster'
import { useRosterText } from '../roster-text'
import { closedColor } from '../styles'
import { RosterTable, useTableDrag } from '../table/RosterTable'
import { nearest } from '../use-drag'
import { WeekCell } from './WeekCell'

const MIN_DAY_WIDTH = 110

interface Props extends ViewProps {
  onOpenDay: (day: string) => void
}

export function WeekView({ roster, currentUserId, change, onChange, onMoveRow, onOpenDay }: Props) {
  const { t } = useTranslation()
  const text = useRosterText()
  const table = useRef<HTMLDivElement>(null)
  const drag = useTableDrag<Change>(table, onChange)
  const { days, shifts, today } = roster
  const shown = drag.preview ?? change
  const working = shifts.filter((shift) => !shift.isSick)
  const isClosed = (day: string) => hoursOn(roster.openingHours, day).hours.length === 0

  function startMoving(event: ReactPointerEvent, shift: RosterShift) {
    drag.start(event, (mouse) => {
      const column = nearest(table.current!.querySelectorAll<HTMLElement>('[data-day]'), mouse, 'x')

      return dragTo(shift, { ...placeOf(shift), userId: drag.personAt(mouse), date: column!.dataset.day! }, roster)
    })
  }

  return (
    <RosterTable
      ref={table}
      roster={roster}
      currentUserId={currentUserId}
      onMoveRow={onMoveRow}
      columns={{ count: days.length, perScreen: days.length, minWidth: MIN_DAY_WIDTH }}
      subtitle={t('roster.openingHours')}
      head={days.map((day) => (
        <th
          key={day}
          data-day={day}
          aria-current={day === today ? 'date' : undefined}
          className={cn(
            'p-0 text-left leading-tight font-medium',
            isClosed(day) && closedColor,
            day === today && 'bg-accent',
          )}
        >
          <button
            type="button"
            className="w-full px-3 py-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            onClick={() => onOpenDay(day)}
          >
            {/* One line high: when "Today" does not fit, it wraps out of sight */}
            <span className="flex h-5 flex-wrap items-center gap-x-1.5 overflow-hidden">
              <span className="leading-5">
                {formatWeekday(days.indexOf(day), 'short')} {Number(day.slice(8))}
              </span>
              {day === today && <Badge className="h-4 px-1.5 text-[0.65rem]">{t('roster.today')}</Badge>}
            </span>
            <span className="block truncate text-xs font-normal text-muted-foreground">
              {text.opening(hoursOn(roster.openingHours, day))}
            </span>
          </button>
        </th>
      ))}
      cells={(person, isYou) =>
        days.map((day) => (
          <td
            key={day}
            className={cn(
              // h-px: lets the content fill the cell
              'h-px p-1 align-top',
              isClosed(day) && closedColor,
              !isYou && day === today && 'bg-accent/40',
            )}
          >
            <WeekCell
              person={person}
              day={day}
              roster={roster}
              shown={shown}
              onChange={onChange}
              onStartMoving={startMoving}
            />
          </td>
        ))
      }
      counts={{
        positions: positionsToCount(roster),
        columns: days.map((day) => ({
          key: day,
          shifts: working.filter((shift) => shift.date === day),
          className: isClosed(day) ? closedColor : undefined,
        })),
        totalLabel: text.hours(countHours(working)),
        total: (ofDay) => (
          <span className="flex flex-wrap gap-x-2">
            <span>{t('roster.people', { count: countPeople(ofDay) })}</span>
            <span>{text.hours(countHours(ofDay))}</span>
          </span>
        ),
      }}
    />
  )
}
