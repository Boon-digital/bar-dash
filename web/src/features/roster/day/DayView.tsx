import { useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { hoursOn } from '@/features/hours/hours'
import { DAY, gaps, toSpan, toTime, type Span } from '@/features/hours/time'
import { cn } from '@/lib/utils'
import { PlusTile } from '../cells/PlusTile'
import { ShiftBlock } from '../cells/ShiftBlock'
import { UnavailableText } from '../cells/UnavailableText'
import { dragTo, type Change, type ViewProps } from '../change'
import {
  countPeople,
  lastPosition,
  lookOf,
  placeOf,
  positionsToCount,
  shiftsDuring,
  toLanes,
  type RosterPerson,
  type RosterShift,
  type ShiftLook,
} from '../roster'
import { useRosterText } from '../roster-text'
import { closedColor, hatched } from '../styles'
import { RosterTable, scrollToColumn, useTableDrag } from '../table/RosterTable'
import { dayRange, firstInView, hourStartsIn, leftAndWidth } from './day-range'
import { drawHours, moveHours, resizeHours } from './drag-math'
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
  const text = useRosterText()
  const table = useRef<HTMLDivElement>(null)
  const drag = useTableDrag<Change>(table, onChange)
  const { today, canManage } = roster
  const shifts = roster.shifts.filter((shift) => shift.date === day)
  const working = shifts.filter((shift) => !shift.isSick)
  const opening = hoursOn(roster.openingHours, day)
  const range = dayRange(opening.hours, shifts, zoom)
  const hourStarts = hourStartsIn(range)
  const closed = gaps(opening.hours, range)
  // What you are dragging now, or else what you dropped and have not saved yet
  const shown = drag.preview ?? change
  const isClosed = (hour: number) => closed.some((gap) => gap.start <= hour && hour + 60 <= gap.end)

  // Start at the opening time after you pick another day or zoom. Layout effect: before you see it, so nothing jumps
  const hoursBefore = (firstInView(opening.hours, range) - range.start) / 60
  useLayoutEffect(() => {
    scrollToColumn(table.current!, hoursBefore, hourStarts.length)
  }, [day, zoom, hoursBefore, hourStarts.length])

  // Which time is below the mouse, in minutes. Asks where the row is now, because it can scroll while you drag
  function timeAt(x: number, track: Element) {
    const { left, width } = track.getBoundingClientRect()

    return range.start + ((x - left) / width) * (range.end - range.start)
  }

  function startMoving(event: ReactPointerEvent, shift: RosterShift) {
    const track = event.currentTarget.closest('[data-track]')!
    const pressedAt = timeAt(event.clientX, track)
    drag.start(event, (mouse) => {
      const times = moveHours(shift, timeAt(mouse.clientX, track) - pressedAt, range)

      return dragTo(shift, { userId: drag.personAt(mouse), date: day, ...times }, roster)
    })
  }

  function startResizing(event: ReactPointerEvent, shift: RosterShift, side: 'start' | 'end') {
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

  // One cell over all the hours. Shifts of one person that overlap go below each other, in lanes
  function row(person: RosterPerson) {
    const ofPerson = shifts.filter((shift) => shift.person.id === person.id)
    const lanes = toLanes(ofPerson)
    const canAdd = canManage && day >= today && !person.hasLeft

    return (
      <td colSpan={hourStarts.length} className="p-0">
        <div
          data-track
          className="relative"
          style={{ height: Math.max(1, lanes.length) * LANE + PADDING }}
          onPointerDown={canAdd ? (event) => startDrawing(event, person.id) : undefined}
        >
          <Background range={range} hourStarts={hourStarts} closed={closed} />
          {canAdd && !drag.preview && (
            <AddTiles
              range={range}
              hourStarts={hourStarts}
              // You still have to pick the end
              onAdd={(startTime) =>
                onChange({ place: { userId: person.id, date: day, startTime, endTime: '' }, isDragged: false })
              }
            />
          )}
          {/* A sick shift already says it, and you would not see it against the same grey */}
          {!ofPerson.some((shift) => shift.isSick) && <Unavailable person={person} day={day} range={range} />}
          {lanes.map((lane, i) =>
            lane.map((shift) => (
              <DayShift
                key={shift.id}
                shift={shift}
                style={{ top: PADDING + i * LANE, ...leftAndWidth(toSpan(shift), range) }}
                canManage={canManage}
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
              style={{ top: PADDING, ...leftAndWidth(toSpan(shown.place), range) }}
            />
          )}
        </div>
      </td>
    )
  }

  return (
    <RosterTable
      ref={table}
      roster={roster}
      currentUserId={currentUserId}
      onMoveRow={onMoveRow}
      columns={{ count: hourStarts.length, perScreen: zoom, minWidth: MIN_HOUR_WIDTH }}
      subtitle={text.opening(opening)}
      head={hourStarts.map((hour) => (
        <th
          key={hour}
          aria-label={toTime(hour)}
          className={cn(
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
      cells={row}
      counts={{
        positions: positionsToCount({ positions: roster.positions, shifts }),
        columns: hourStarts.map((hour) => ({
          key: hour,
          shifts: shiftsDuring(working, { start: hour, end: hour + 60 }),
          className: cn('px-1.5', isClosed(hour) && closedColor),
        })),
        total: countPeople,
      }}
    />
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
function Background({ range, hourStarts, closed }: { range: Span; hourStarts: number[]; closed: Span[] }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {closed.map((gap) => (
        <div key={gap.start} className={cn('absolute inset-y-0', closedColor)} style={leftAndWidth(gap, range)} />
      ))}
      {/* The first hour already has the line of the cell */}
      {hourStarts.slice(1).map((hour) => (
        <div
          key={hour}
          className="absolute inset-y-0 border-l"
          style={{ left: leftAndWidth({ start: hour, end: hour }, range).left }}
        />
      ))}
    </div>
  )
}

interface AddTilesProps {
  range: Span
  hourStarts: number[]
  onAdd: (startTime: string) => void
}

// One for every hour: click, and the new shift starts then. Not after midnight, because that is already the next day.
// Not real buttons: with the Tab key you would need hundreds of steps. There is the button "Add shift" for that
function AddTiles({ range, hourStarts, onAdd }: AddTilesProps) {
  return hourStarts
    .filter((hour) => hour < DAY)
    .map((hour) => (
      <div
        key={hour}
        data-hour={toTime(hour)}
        className="group/add absolute inset-y-0 cursor-pointer p-1"
        style={leftAndWidth({ start: hour, end: hour + 60 }, range)}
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
      style={{ top: PADDING, ...leftAndWidth(gap, range) }}
    >
      {/* Part of the day: the lines say enough, and often there is no room */}
      {availability.hours.length === 0 && (
        // sticky: stays next to the names when you scroll (--sticky-left: see RosterTable)
        <span className="sticky left-(--sticky-left) flex min-w-0 items-center gap-2">
          <UnavailableText availability={availability} />
        </span>
      )}
    </div>
  ))
}

interface DayShiftProps {
  shift: RosterShift
  style: { top: number; left: string; width: string }
  canManage: boolean
  isFaded: boolean
  onOpen: () => void
  onStartMoving: (event: ReactPointerEvent, shift: RosterShift) => void
  onStartResizing: (event: ReactPointerEvent, shift: RosterShift, side: 'start' | 'end') => void
}

function DayShift({ shift, style, canManage, isFaded, onOpen, onStartMoving, onStartResizing }: DayShiftProps) {
  const text = useRosterText()
  const look = lookOf(shift)
  const canDrag = canManage && !shift.isOver

  return (
    <ShiftBlock
      look={look}
      isSick={shift.isSick}
      warning={text.warning(shift.problems, shift.person.name)}
      dragState={isFaded ? 'faded' : undefined}
      aria-label={text.shift(look, shift.person.name, shift.isSick)}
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
