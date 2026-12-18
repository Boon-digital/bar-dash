import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { hoursOn } from '@/features/hours/hours'
import { formatDay, formatWeekday } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PlusTile } from '../cells/PlusTile'
import { ShiftBlock } from '../cells/ShiftBlock'
import { UnavailableText } from '../cells/UnavailableText'
import { dragTo, type Change, type ViewProps } from '../change'
import {
  countHours,
  countPeople,
  lookOf,
  placeOf,
  positionsToCount,
  type RosterPerson,
  type RosterShift,
} from '../roster'
import { useRosterText } from '../roster-text'
import { closedColor, hatched } from '../styles'
import { RosterTable, useTableDrag } from '../table/RosterTable'
import { nearest } from '../use-drag'

// Narrower than this, you can't read a day any more. Then the table gets wider than the screen
const MIN_DAY_WIDTH = 110

interface Props extends ViewProps {
  onOpenDay: (day: string) => void
}

// One column per day. Drag a shift to another day or another person, or click an empty cell to add one.
// Drag a name to give that row another place
export function WeekView({ roster, currentUserId, change, onChange, onMoveRow, onOpenDay }: Props) {
  const { t } = useTranslation()
  const text = useRosterText()
  const table = useRef<HTMLDivElement>(null)
  const drag = useTableDrag<Change>(table, onChange)
  const { days, shifts, today } = roster
  // What you are dragging now, or else what you dropped and have not saved yet
  const shown = drag.preview ?? change
  const working = shifts.filter((shift) => !shift.isSick)
  // Closed all day: the whole column is darker, the same as the closed hours in the Day view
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
            {/* One line high: when "Today" does not fit, it goes to the second line and you don't see it */}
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
              // h-px: a table cell is always at least as high as its content, and now the content can fill it
              'h-px p-1 align-top',
              isClosed(day) && closedColor,
              !isYou && day === today && 'bg-accent/40',
            )}
          >
            <Cell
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

interface CellProps {
  person: RosterPerson
  day: string
  roster: ViewProps['roster']
  // The change that the roster already shows
  shown: Change | null
  onChange: (change: Change) => void
  onStartMoving: (event: ReactPointerEvent, shift: RosterShift) => void
}

// One person on one day: their shifts below each other, or else whether they can work
function Cell({ person, day, roster, shown, onChange, onStartMoving }: CellProps) {
  const { t } = useTranslation()
  const text = useRosterText()
  const { today, canManage } = roster
  const shifts = roster.shifts.filter((shift) => shift.person.id === person.id && shift.date === day)
  // The shift that you are dragging to this cell
  const moved =
    shown?.isDragged && shown.place.userId === person.id && shown.place.date === day ? shown.shift : undefined
  const availability = person.availability && hoursOn(person.availability, day)

  if (shifts.length === 0 && !moved) {
    const canAdd = canManage && day >= today && !person.hasLeft
    const unavailable = availability?.hours.length === 0 && (
      <span
        className={cn(
          '@container flex h-11 w-full items-center gap-2 rounded-md px-2 text-left text-xs leading-tight',
          hatched,
        )}
      >
        <UnavailableText availability={availability} />
      </span>
    )

    if (!canAdd) return unavailable || <div className="h-11" />

    return (
      <button
        type="button"
        aria-label={t('roster.add.cell', { name: person.name, day: formatDay(day) })}
        className="group/add flex h-full min-h-11 w-full rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={() =>
          onChange({ place: { userId: person.id, date: day, startTime: '', endTime: '' }, isDragged: false })
        }
      >
        {unavailable || <PlusTile />}
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      {shifts.map((shift) => {
        const look = lookOf(shift)

        return (
          <ShiftBlock
            key={shift.id}
            look={look}
            isSick={shift.isSick}
            warning={text.warning(shift.problems, person.name)}
            dragState={shown?.isDragged && shown.shift?.id === shift.id ? 'faded' : undefined}
            aria-label={text.shift(look, person.name, shift.isSick)}
            className={cn(canManage && !shift.isOver && 'cursor-grab')}
            onClick={canManage ? () => onChange({ shift, place: placeOf(shift), isDragged: false }) : undefined}
            // Also when it is over: then the mouse shows that it can't move
            onPointerDown={canManage ? (event) => onStartMoving(event, shift) : undefined}
          />
        )
      })}
      {moved && <ShiftBlock look={lookOf(moved, shown?.place)} dragState="preview" />}
    </div>
  )
}
