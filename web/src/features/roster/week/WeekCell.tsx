import type { PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { hoursOn } from '@/features/hours/hours'
import { formatDay } from '@/lib/format'
import { cn } from '@/lib/utils'
import { BLOCK_HEIGHT, PlusTile, ShiftBlock, UnavailableBlock } from '../blocks'
import type { Change } from '../change'
import { lookOf, placeOf, type Roster, type RosterPerson, type RosterShift } from '../roster'
import { useRosterText } from '../roster-text'

interface Props {
  person: RosterPerson
  day: string
  roster: Roster
  // The change that the roster already shows
  shown: Change | null
  onChange: (change: Change) => void
  onStartMoving: (event: ReactPointerEvent, shift: RosterShift) => void
}

// One person on one day: their shifts below each other, or else whether they can work
export function WeekCell({ person, day, roster, shown, onChange, onStartMoving }: Props) {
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
      <UnavailableBlock availability={availability} className="w-full" />
    )

    if (!canAdd) return unavailable || <div style={{ height: BLOCK_HEIGHT }} />

    return (
      <button
        type="button"
        aria-label={t('roster.add.cell', { name: person.name, day: formatDay(day) })}
        className="group/add flex h-full w-full rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        style={{ minHeight: BLOCK_HEIGHT }}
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
