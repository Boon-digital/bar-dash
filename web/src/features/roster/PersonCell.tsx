import type { PointerEvent as ReactPointerEvent } from 'react'
import { GripVertical } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PersonName } from '@/features/users/PersonName'
import { cn } from '@/lib/utils'
import { countHours, isSick, type Roster, type RosterPerson } from './roster'
import { useRosterText } from './roster-text'
import { nameColumn } from './styles'

interface Props {
  person: RosterPerson
  roster: Roster
  isYou: boolean
  // Only for managers: the whole cell is what you grab to give the row another place
  onStartDrag?: (event: ReactPointerEvent) => void
}

// The start of a row: who it is, and how many hours they work this week
export function PersonCell({ person, roster, isYou, onStartDrag }: Props) {
  const { t } = useTranslation()
  const text = useRosterText()
  const shifts = roster.shifts.filter(
    (shift) => shift.person.id === person.id && !isSick({ userId: person.id, date: shift.date }, roster.people),
  )

  return (
    <th scope="row" className={cn(nameColumn, 'py-1', onStartDrag && 'cursor-grab pl-5')} onPointerDown={onStartDrag}>
      {/* In the space left of the avatar (pl-5 makes it wider), when you point at the row (the row has group/row) */}
      {onStartDrag && (
        <GripVertical
          aria-hidden
          className="absolute top-1/2 left-1 size-3.5 -translate-y-1/2 text-muted-foreground opacity-0 group-hover/row:opacity-100"
        />
      )}
      <PersonName name={person.name}>
        {[isYou && t('roster.you'), text.hours(countHours(shifts))].filter(Boolean).join(' · ')}
      </PersonName>
    </th>
  )
}
