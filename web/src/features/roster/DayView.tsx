import { useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Shift } from '@bardash/shared'
import { cn } from '@/lib/utils'
import { dragTo, type Change, type ViewProps } from './change'
import { dayRange, firstInView, hoursIn, position as positionInDay } from './day-range'
import { drawHours, moveHours, resizeHours } from './drag-math'
import { CountRows } from './CountRows'
import { EndFade } from './EndFade'
import { PersonCell } from './PersonCell'
import { PlusTile } from './PlusTile'
import { RowLine } from './RowLine'
import {
  countPeople,
  DAY,
  findProblems,
  gaps,
  hoursOn,
  isOver,
  isSick,
  lastPosition,
  lookOf,
  placeOf,
  positionsToCount,
  shiftsDuring,
  toLanes,
  toSpan,
  toTime,
  type RosterPerson,
  type ShiftLook,
  type Span,
} from './roster'
import { useRosterText } from './roster-text'
import { ShiftBlock } from './ShiftBlock'
import {
  bodyRows,
  closedColor,
  column,
  FADE_WIDTH,
  hatched,
  headRows,
  NAME_WIDTH,
  nameColumn,
  scroller,
  yourRow,
} from './styles'
import { UnavailableText } from './UnavailableText'
import { nearest, useDrag } from './use-drag'
import { useRowDrag } from './use-row-drag'
import type { Zoom } from './zoom'

// In pixels. A lane is one shift high, with some room below it
const LANE = 48
const PADDING = 4
// On a small screen fewer hours fit than you picked. Otherwise you can't read them any more
const MIN_HOUR_WIDTH = 28

interface Props extends ViewProps {
  day: string
  // How many hours fit on the screen
  zoom: Zoom
}

// One column per hour, and you scroll sideways for the hours that don't fit.
// Drag a shift to another time or another person, pull its sides to make it longer or shorter,
// or click or draw in an empty place for a new one
export function DayView({ day, zoom, roster, currentUserId, change, onChange, onMoveRow }: Props) {
  const { t } = useTranslation()
  const text = useRosterText()
  const table = useRef<HTMLTableElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const drag = useDrag<Change>(scrollerRef, onChange)
  const rows = useRowDrag(table, onMoveRow)
  const { people, today, canManage } = roster
  const shifts = roster.shifts.filter((shift) => shift.date === day)
  const working = shifts.filter((shift) => !isSick(placeOf(shift), people))
  const opening = hoursOn(roster.openingHours, day)
  const range = dayRange(opening.hours, shifts, zoom)
  const hours = hoursIn(range)
  const closed = gaps(opening.hours, range)
  // What you are dragging now, or else what you dropped and have not saved yet
  const shown = drag.preview ?? change
  const isClosed = (hour: number) => closed.some((gap) => gap.start <= hour && hour + 60 <= gap.end)

  // Start at the opening time after you pick another day or zoom. Layout effect: before you see it, so nothing jumps
  const hoursBefore = (firstInView(opening.hours, range) - range.start) / 60
  useLayoutEffect(() => {
    const hourWidth = (table.current!.offsetWidth - NAME_WIDTH) / hours.length
    scrollerRef.current!.scrollLeft = hoursBefore * hourWidth
  }, [day, zoom, hoursBefore, hours.length])

  // Which time is below the mouse, in minutes. Asks where the row is now, because it can scroll while you drag
  function timeAt(x: number, track: Element) {
    const { left, width } = track.getBoundingClientRect()

    return range.start + ((x - left) / width) * (range.end - range.start)
  }

  function startMoving(event: ReactPointerEvent, shift: Shift) {
    const track = event.currentTarget.closest('[data-track]')!
    const pressedAt = timeAt(event.clientX, track)
    drag.start(event, (mouse) => {
      const row = nearest(table.current!.querySelectorAll<HTMLElement>('[data-person]'), mouse, 'y')
      const times = moveHours(shift, timeAt(mouse.clientX, track) - pressedAt, range)

      return dragTo(shift, { userId: row!.dataset.person!, date: day, ...times }, roster)
    })
  }

  function startResizing(event: ReactPointerEvent, shift: Shift, side: 'start' | 'end') {
    const track = event.currentTarget.closest('[data-track]')!
    const pressedAt = timeAt(event.clientX, track)
    drag.start(
      event,
      (mouse) => {
        const times = resizeHours(shift, side, timeAt(mouse.clientX, track) - pressedAt, range)

        return dragTo(shift, { ...placeOf(shift), ...times }, roster)
      },
      'ew-resize',
    )
  }

  function startDrawing(event: ReactPointerEvent, userId: string) {
    const track = event.currentTarget
    const pressedAt = timeAt(event.clientX, track)
    drag.start(
      event,
      (mouse) => ({
        place: { userId, date: day, ...drawHours(pressedAt, timeAt(mouse.clientX, track), range) },
        isDragged: true,
      }),
      'ew-resize',
    )
  }

  return (
    <div ref={scrollerRef} className={scroller}>
      <table
        ref={table}
        className="table-fixed border-collapse text-sm select-none"
        style={{
          // 100% is what you see. With 18 hours and a zoom of 6, the hours are 3 times as wide as that
          width: `calc(${NAME_WIDTH}px + (100% - ${NAME_WIDTH}px) * ${hours.length / zoom})`,
          minWidth: NAME_WIDTH + hours.length * MIN_HOUR_WIDTH,
        }}
      >
        <thead className={headRows}>
          <tr className="border-b">
            <th className={cn(nameColumn, 'py-2 leading-tight font-medium')} style={{ width: NAME_WIDTH }}>
              {t('roster.people', { count: people.length })}
              <div className="truncate text-xs font-normal text-muted-foreground">{text.opening(opening)}</div>
            </th>
            {hours.map((hour) => (
              <th
                key={hour}
                aria-label={toTime(hour)}
                className={cn(
                  column,
                  'px-1 text-left text-xs font-medium text-muted-foreground tabular-nums',
                  isClosed(hour) && closedColor,
                )}
              >
                {/* "18" when there is no room for "18:00" */}
                <div className="@container">
                  {toTime(hour).slice(0, 2)}
                  <span className="hidden @min-[2.25rem]:inline">:00</span>
                </div>
              </th>
            ))}
            <EndFade />
          </tr>
        </thead>

        <tbody className={bodyRows}>
          {people.map((person) => {
            const ofPerson = shifts.filter((shift) => shift.person.id === person.id)
            const lanes = toLanes(ofPerson)
            const isYou = !canManage && person.id === currentUserId
            const canAdd = canManage && day >= today && !person.hasLeft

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
                <td colSpan={hours.length} className="p-0">
                  <div
                    data-track
                    className="relative"
                    style={{ height: Math.max(1, lanes.length) * LANE + PADDING }}
                    onPointerDown={canAdd ? (event) => startDrawing(event, person.id) : undefined}
                  >
                    <Background range={range} hours={hours} closed={closed} />
                    {canAdd && !drag.preview && (
                      <AddTiles
                        range={range}
                        hours={hours}
                        // You still have to pick the end
                        onAdd={(startTime) =>
                          onChange({
                            place: { userId: person.id, date: day, startTime, endTime: '' },
                            isDragged: false,
                          })
                        }
                      />
                    )}
                    {/* A sick shift already says it, and you would not see it against the same grey */}
                    {!(lanes.length > 0 && isSick({ userId: person.id, date: day }, people)) && (
                      <Unavailable person={person} day={day} range={range} />
                    )}
                    {lanes.map((lane, i) =>
                      lane.map((shift) => (
                        <DayShift
                          key={shift.id}
                          shift={shift}
                          style={{ top: PADDING + i * LANE, ...positionInDay(toSpan(shift), range) }}
                          roster={roster}
                          isFaded={shown?.isDragged === true && shown.shift?.id === shift.id}
                          onOpen={() => onChange({ shift, place: placeOf(shift), isDragged: false })}
                          onStartMoving={startMoving}
                          onStartResizing={startResizing}
                        />
                      )),
                    )}
                    {shown?.isDragged && shown.place.userId === person.id && shown.place.date === day && (
                      <ShiftBlock
                        look={previewLook(shown, roster)}
                        dragState="preview"
                        className="absolute"
                        style={{ top: PADDING, ...positionInDay(toSpan(shown.place), range) }}
                      />
                    )}
                  </div>
                </td>
                <EndFade />
              </tr>
            )
          })}
        </tbody>

        {canManage && (
          <CountRows
            positions={positionsToCount({ positions: roster.positions, shifts })}
            columns={hours.map((hour) => ({
              key: hour,
              shifts: shiftsDuring(working, { start: hour, end: hour + 60 }),
              className: cn('px-1.5', isClosed(hour) && closedColor),
            }))}
            total={countPeople}
          />
        )}
      </table>
      <RowLine move={rows.preview} />
    </div>
  )
}

// A shift you move keeps its position. One that you draw already shows the position that the dialog will start with
function previewLook({ shift, place }: Change, roster: ViewProps['roster']): ShiftLook {
  if (shift) return lookOf(shift, place)

  const positionId = lastPosition(place.userId, roster)

  return { ...place, position: roster.positions.find((position) => position.id === positionId), status: 'draft' }
}

// The lines between the hours, and darker when the bar is closed.
// pointer-events-none: the mouse goes through it, so you can draw on the row itself
function Background({ range, hours, closed }: { range: Span; hours: number[]; closed: Span[] }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {closed.map((gap) => (
        <div key={gap.start} className={cn('absolute inset-y-0', closedColor)} style={positionInDay(gap, range)} />
      ))}
      {/* The first hour already has the line of the cell */}
      {hours.slice(1).map((hour) => (
        <div
          key={hour}
          className="absolute inset-y-0 border-l"
          style={{ left: positionInDay({ start: hour, end: hour }, range).left }}
        />
      ))}
    </div>
  )
}

interface AddTilesProps {
  range: Span
  hours: number[]
  onAdd: (startTime: string) => void
}

// One for every hour: click, and the new shift starts then. Not after midnight, because that is already the next day.
// Not real buttons: with the Tab key you would need hundreds of steps. There is the button "Add shift" for that
function AddTiles({ range, hours, onAdd }: AddTilesProps) {
  return hours
    .filter((hour) => hour < DAY)
    .map((hour) => (
      <div
        key={hour}
        data-hour={toTime(hour)}
        className="group/add absolute inset-y-0 cursor-pointer p-1"
        style={positionInDay({ start: hour, end: hour + 60 }, range)}
        onClick={() => onAdd(toTime(hour))}
      >
        <PlusTile />
      </div>
    ))
}

// The hours that someone can't work
function Unavailable({ person, day, range }: { person: RosterPerson; day: string; range: Span }) {
  if (!person.availability) return null

  const availability = hoursOn(person.availability, day)

  return gaps(availability.hours, range).map((gap) => (
    <div
      key={gap.start}
      className={cn(
        '@container pointer-events-none absolute flex h-11 items-center overflow-clip rounded-md px-2 text-xs leading-tight',
        hatched,
      )}
      style={{ top: PADDING, ...positionInDay(gap, range) }}
    >
      {/* Part of the day: the lines say enough, and often there is no room */}
      {availability.hours.length === 0 && (
        // sticky: stays next to the names when you scroll
        <span className="sticky flex min-w-0 items-center gap-2" style={{ left: NAME_WIDTH + FADE_WIDTH }}>
          <UnavailableText availability={availability} />
        </span>
      )}
    </div>
  ))
}

interface DayShiftProps {
  shift: Shift
  style: { top: number; left: string; width: string }
  roster: ViewProps['roster']
  isFaded: boolean
  onOpen: () => void
  onStartMoving: (event: ReactPointerEvent, shift: Shift) => void
  onStartResizing: (event: ReactPointerEvent, shift: Shift, side: 'start' | 'end') => void
}

function DayShift({ shift, style, roster, isFaded, onOpen, onStartMoving, onStartResizing }: DayShiftProps) {
  const text = useRosterText()
  const { people, now, canManage } = roster
  const look = lookOf(shift)
  const sick = isSick(look, people)
  const canDrag = canManage && !isOver(shift, now)
  // When it is over there is nothing to decide any more
  const problems = canDrag && !sick ? findProblems(look, roster, shift.id) : []

  return (
    <ShiftBlock
      look={look}
      isSick={sick}
      warning={problems.map((problem) => text.problem(problem, shift.person.name)).join('. ') || undefined}
      dragState={isFaded ? 'faded' : undefined}
      aria-label={text.shift(look, shift.person.name, sick)}
      className={cn('absolute', canDrag && 'cursor-grab')}
      style={style}
      onClick={canManage ? onOpen : undefined}
      // Also when it is over: then the mouse shows that it can't move
      onPointerDown={canManage ? (event) => onStartMoving(event, shift) : undefined}
    >
      {canDrag && (
        <>
          <span
            data-side="start"
            className="absolute inset-y-0 left-0 w-2 cursor-ew-resize"
            onPointerDown={(event) => onStartResizing(event, shift, 'start')}
          />
          <span
            data-side="end"
            className="absolute inset-y-0 right-0 w-2 cursor-ew-resize"
            onPointerDown={(event) => onStartResizing(event, shift, 'end')}
          />
        </>
      )}
    </ShiftBlock>
  )
}
