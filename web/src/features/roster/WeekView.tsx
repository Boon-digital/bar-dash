import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Shift } from '@bardash/shared'
import { Badge } from '@/components/ui/badge'
import { formatDay, formatWeekday } from '@/lib/format'
import { cn } from '@/lib/utils'
import { dragTo, type Change, type ViewProps } from './change'
import { CountRows } from './CountRows'
import { EndFade } from './EndFade'
import { PersonCell } from './PersonCell'
import { PlusTile } from './PlusTile'
import { RowLine } from './RowLine'
import {
  countHours,
  countPeople,
  findProblems,
  hoursOn,
  isOver,
  isSick,
  lookOf,
  placeOf,
  positionsToCount,
  type RosterPerson,
} from './roster'
import { useRosterText } from './roster-text'
import { ShiftBlock } from './ShiftBlock'
import { bodyRows, closedColor, column, hatched, headRows, NAME_WIDTH, nameColumn, scroller, yourRow } from './styles'
import { UnavailableText } from './UnavailableText'
import { nearest, useDrag } from './use-drag'
import { useRowDrag } from './use-row-drag'

interface Props extends ViewProps {
  onOpenDay: (day: string) => void
}

// One column per day. Drag a shift to another day or another person, or click an empty cell to add one.
// Drag a name to give that row another place
export function WeekView({ roster, currentUserId, change, onChange, onMoveRow, onOpenDay }: Props) {
  const { t } = useTranslation()
  const text = useRosterText()
  const table = useRef<HTMLTableElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const drag = useDrag<Change>(scrollerRef, onChange)
  const rows = useRowDrag(table, onMoveRow)
  const { days, people, shifts, today, canManage } = roster
  // What you are dragging now, or else what you dropped and have not saved yet
  const shown = drag.preview ?? change
  const working = shifts.filter((shift) => !isSick(placeOf(shift), people))
  // Closed all day: the whole column is darker, the same as the closed hours in the Day view
  const isClosed = (day: string) => hoursOn(roster.openingHours, day).hours.length === 0

  function startMoving(event: ReactPointerEvent, shift: Shift) {
    drag.start(event, (mouse) => {
      const row = nearest(table.current!.querySelectorAll<HTMLElement>('[data-person]'), mouse, 'y')
      const column = nearest(table.current!.querySelectorAll<HTMLElement>('[data-day]'), mouse, 'x')

      return dragTo(shift, { ...placeOf(shift), userId: row!.dataset.person!, date: column!.dataset.day! }, roster)
    })
  }

  return (
    <div ref={scrollerRef} className={scroller}>
      <table ref={table} className="w-full min-w-240 table-fixed border-collapse text-sm select-none">
        <thead className={headRows}>
          <tr className="border-b">
            <th className={cn(nameColumn, 'py-2 leading-tight font-medium')} style={{ width: NAME_WIDTH }}>
              <div className="leading-5">{t('roster.people', { count: people.length })}</div>
              <div className="text-xs font-normal text-muted-foreground">{t('roster.openingHours')}</div>
            </th>
            {days.map((day) => (
              <th
                key={day}
                data-day={day}
                aria-current={day === today ? 'date' : undefined}
                className={cn(
                  column,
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
            <EndFade />
          </tr>
        </thead>

        <tbody className={bodyRows}>
          {people.map((person) => {
            const isYou = !canManage && person.id === currentUserId

            return (
              <tr
                key={person.id}
                data-person={person.id}
                className={cn(
                  'group/row border-b last:border-b-0',
                  isYou && yourRow,
                  rows.preview?.personId === person.id && 'opacity-40',
                )}
              >
                <PersonCell
                  person={person}
                  roster={roster}
                  isYou={isYou}
                  onStartDrag={canManage ? (event) => rows.start(event, person.id) : undefined}
                />
                {days.map((day) => (
                  <td
                    key={day}
                    className={cn(
                      // h-px: a table cell is always at least as high as its content, and now the content can fill it
                      'h-px p-1 align-top',
                      column,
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
                ))}
                <EndFade />
              </tr>
            )
          })}
        </tbody>

        {canManage && (
          <CountRows
            positions={positionsToCount(roster)}
            columns={days.map((day) => ({
              key: day,
              shifts: working.filter((shift) => shift.date === day),
              className: isClosed(day) ? closedColor : undefined,
            }))}
            totalLabel={text.hours(countHours(working))}
            total={(ofDay) => (
              <span className="flex flex-wrap gap-x-2">
                <span>{t('roster.people', { count: countPeople(ofDay) })}</span>
                <span>{text.hours(countHours(ofDay))}</span>
              </span>
            )}
          />
        )}
      </table>
      <RowLine move={rows.preview} />
    </div>
  )
}

interface CellProps {
  person: RosterPerson
  day: string
  roster: ViewProps['roster']
  // The change that the roster already shows
  shown: Change | null
  onChange: (change: Change) => void
  onStartMoving: (event: ReactPointerEvent, shift: Shift) => void
}

// One person on one day: their shifts below each other, or else whether they can work
function Cell({ person, day, roster, shown, onChange, onStartMoving }: CellProps) {
  const { t } = useTranslation()
  const text = useRosterText()
  const { now, today, people, canManage } = roster
  const shifts = roster.shifts.filter((shift) => shift.person.id === person.id && shift.date === day)
  const sick = isSick({ userId: person.id, date: day }, people)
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
        const isPast = isOver(shift, now)
        // When it is over there is nothing to decide any more
        const problems = canManage && !isPast && !sick ? findProblems(look, roster, shift.id) : []

        return (
          <ShiftBlock
            key={shift.id}
            look={look}
            isSick={sick}
            warning={problems.map((problem) => text.problem(problem, person.name)).join('. ') || undefined}
            dragState={shown?.isDragged && shown.shift?.id === shift.id ? 'faded' : undefined}
            aria-label={text.shift(look, person.name, sick)}
            className={cn(canManage && !isPast && 'cursor-grab')}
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
