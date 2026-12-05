import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Position, Shift } from '@bardash/shared'
import { dotColors } from '@/features/positions/colors'
import { cn } from '@/lib/utils'
import { EndFade } from './EndFade'
import { countPeople } from './roster'
import { column as columnStyle, headRows, nameColumn } from './styles'

interface Props {
  positions: Position[]
  // A day or an hour, with the shifts to count in it
  columns: { key: string | number; shifts: Shift[]; className?: string }[]
  // Next to "Planned", e.g. the hours of the whole week
  totalLabel?: string
  // What the last row says about a column
  total: (shifts: Shift[]) => ReactNode
}

// The rows at the bottom of both views: how many people there are per position, and together
export function CountRows({ positions, columns, totalLabel, total }: Props) {
  const { t } = useTranslation()

  return (
    <tfoot className={cn(headRows, 'border-t text-xs text-muted-foreground')}>
      {positions.map((position) => (
        <tr key={position.id}>
          <th scope="row" className={cn(nameColumn, 'py-1.5 font-medium')}>
            <span className="flex items-center gap-2">
              <span className={cn('size-2 shrink-0 rounded-full', dotColors[position.color])} />
              <span className="truncate">{position.name}</span>
            </span>
          </th>
          {columns.map((column) => (
            <td key={column.key} className={cn(columnStyle, 'px-3 tabular-nums', column.className)}>
              {countPeople(column.shifts.filter((shift) => shift.position.id === position.id))}
            </td>
          ))}
          <EndFade />
        </tr>
      ))}
      <tr className="border-t">
        <th scope="row" className={cn(nameColumn, 'py-2.5 font-medium')}>
          {[t('roster.planned'), totalLabel].filter(Boolean).join(' · ')}
        </th>
        {columns.map((column) => (
          <td key={column.key} className={cn(columnStyle, 'px-3 tabular-nums', column.className)}>
            {total(column.shifts)}
          </td>
        ))}
        <EndFade />
      </tr>
    </tfoot>
  )
}
