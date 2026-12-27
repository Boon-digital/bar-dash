import type { PointerEvent as ReactPointerEvent } from 'react'
import { cn } from '@/lib/utils'
import { ShiftBlock } from '../blocks'
import { lookOf, type RosterShift } from '../roster'
import { useRosterText } from '../roster-text'

interface Props {
  shift: RosterShift
  // top in pixels, left and width in percent
  style: { top: number; left: string; width: string }
  canManage: boolean
  isFaded: boolean
  onOpen: () => void
  onStartMoving: (event: ReactPointerEvent, shift: RosterShift) => void
  onStartResizing: (event: ReactPointerEvent, shift: RosterShift, side: 'start' | 'end') => void
}

export function DayShift({ shift, style, canManage, isFaded, onOpen, onStartMoving, onStartResizing }: Props) {
  const text = useRosterText()
  const look = lookOf(shift)
  const canDrag = canManage && !shift.isOver

  return (
    <ShiftBlock
      look={look}
      isSick={shift.isSick}
      warning={text.warning(shift.problems, shift.person.name)}
      hasLock={canManage && shift.status === 'published'}
      dragState={isFaded ? 'faded' : undefined}
      aria-label={text.shift(look, shift.person.name, shift.isSick)}
      className={cn('absolute', canDrag && 'cursor-grab')}
      style={style}
      onClick={canManage ? onOpen : undefined}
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
