import { useTranslation } from 'react-i18next'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { initials } from '@/lib/format'
import { countHours, isSick, type Roster, type RosterPerson } from './roster'
import { useRosterText } from './roster-text'

interface Props {
  person: RosterPerson
  roster: Roster
  isYou: boolean
}

// The start of a row: who it is, and how many hours they work this week
export function PersonCell({ person, roster, isYou }: Props) {
  const { t } = useTranslation()
  const text = useRosterText()
  const shifts = roster.shifts.filter(
    (shift) => shift.person.id === person.id && !isSick({ userId: person.id, date: shift.date }, roster.people),
  )

  return (
    <div className="flex items-center gap-2.5">
      <Avatar>
        <AvatarFallback className="text-xs">{initials(person.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 leading-tight">
        <div className="truncate font-medium">{person.name}</div>
        <div className="text-xs font-normal text-muted-foreground">
          {[isYou && t('roster.you'), text.hours(countHours(shifts))].filter(Boolean).join(' · ')}
        </div>
      </div>
    </div>
  )
}
