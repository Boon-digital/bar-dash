import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { HoursOwner } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface Props {
  // Empty while it is loading
  people?: HoursOwner[]
  // The ids of the people you want to see. Empty = everyone
  picked: string[]
  onChange: (picked: string[]) => void
}

// A list with checkmarks. It stays open after a click, so you can pick more than one person
export function PeopleFilter({ people = [], picked, onChange }: Props) {
  const { t } = useTranslation()
  const names = people.filter((person) => picked.includes(person.id)).map((person) => person.name)
  const text =
    names.length === 0
      ? t('availability.filter.everyone')
      : names.length === 1
        ? names[0]
        : t('availability.filter.amount', { amount: names.length })

  function toggle(id: string) {
    const next = picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id]

    onChange(next)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={people.length === 0}
        render={<Button variant="outline" aria-label={`${t('availability.filter.label')}: ${text}`} />}
      >
        <span className="max-w-48 truncate">{text}</span>
        <ChevronDown className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuCheckboxItem checked={names.length === 0} onCheckedChange={() => onChange([])}>
          {t('availability.filter.everyone')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        {people.map((person) => (
          <DropdownMenuCheckboxItem
            key={person.id}
            checked={picked.includes(person.id)}
            onCheckedChange={() => toggle(person.id)}
          >
            <span className="truncate">{person.name}</span>
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
