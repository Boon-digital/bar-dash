import { useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { DAY, gaps, toSpan, toTime, type Span } from '@bardash/shared'
import { BLOCK_HEIGHT } from '@/features/hours/block-styles'
import { hoursOn } from '@/features/hours/hours'
import { cn } from '@/lib/utils'
import { PlusTile, ShiftBlock, UnavailableBlock } from '../blocks'
import { dragTo, type Change, type ViewProps } from '../change'
import {
  countPeople,
  lastPosition,
  lookOf,
  placeOf,
  positionsToCount,
  toLanes,
  shiftsDuring,
  type RosterPerson,
  type RosterShift,
  type ShiftLook,
} from '../roster'
import { useRosterText } from '../roster-text'
import { closedColor } from '../styles'
import { RosterTable, scrollToColumn, useTableDrag } from '../table/RosterTable'
import { dayRange, firstInView, hourStartsIn, leftAndWidth } from './day-range'
import { DayShift } from './DayShift'
import { drawHours, moveHours, resizeHours } from './drag-math'
import type { Zoom } from './zoom'

// In pixels
const PADDING = 4
const LANE = BLOCK_HEIGHT + PADDING
const MIN_HOUR_WIDTH = 28

interface Props extends ViewProps {
  day: string
  zoom: Zoom
}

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
  const shown = drag.preview ?? change
  const isClosed = (hour: number) => closed.some((gap) => gap.start <= hour && hour + 60 <= gap.end)

  // Layout effect: scrolls before paint, so nothing jumps
  const hoursBefore = (firstInView(opening.hours, range) - range.start) / 60
  useLayoutEffect(() => {
    scrollToColumn(table.current!, hoursBefore, hourStarts.length)
  }, [day, zoom, hoursBefore, hourStarts.length])

  // Measures the row now: it can scroll while you drag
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
              onAdd={(startTime) =>
                onChange({ place: { userId: person.id, date: day, startTime, endTime: '' }, isDragged: false })
              }
            />
          )}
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

function previewLook({ shift, place }: Change, roster: ViewProps['roster']): ShiftLook {
  if (shift) return lookOf(shift, place)

  const positionId = lastPosition(place.userId, roster)

  return {
    ...place,
    position: roster.positions.find((position) => position.id === positionId),
    status: roster.weekStatus?.isPublished ? 'published' : 'draft',
  }
}

// pointer-events-none: so you can draw on the row below
function Background({ range, hourStarts, closed }: { range: Span; hourStarts: number[]; closed: Span[] }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {closed.map((gap) => (
        <div key={gap.start} className={cn('absolute inset-y-0', closedColor)} style={leftAndWidth(gap, range)} />
      ))}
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

// Not real buttons: Tab would need hundreds of steps. "Add shift" covers that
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

function Unavailable({ person, day, range }: { person: RosterPerson; day: string; range: Span }) {
  if (!person.availability) return null

  const availability = hoursOn(person.availability, day)

  return gaps(availability.hours, range).map((gap) => (
    <UnavailableBlock
      key={gap.start}
      availability={availability}
      className="pointer-events-none absolute"
      style={{ top: PADDING, ...leftAndWidth(gap, range) }}
    />
  ))
}
