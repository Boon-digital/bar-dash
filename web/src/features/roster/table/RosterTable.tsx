import { useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { Position, Shift } from '@bardash/shared'
import { dotColors } from '@/features/positions/colors'
import { cn } from '@/lib/utils'
import { countPeople, type Roster, type RosterPerson } from '../roster'
import { nearest, useDrag } from '../use-drag'
import { PersonCell } from './PersonCell'
import { bodyRows, columnLines, FADE_WIDTH, headRows, NAME_WIDTH, nameColumn, scroller, yourRow } from './styles'
import { useRowDrag, type RowMove } from './use-row-drag'

// The columns next to the names: one per day, or one per hour
interface Columns {
  count: number
  // How many fit on the screen. You scroll sideways for the rest
  perScreen: number
  // In pixels: on a small screen fewer fit, because narrower you can't read them
  minWidth: number
}

// The rows at the bottom: how many people there are per position, and together
export interface Counts {
  positions: Position[]
  // A day or an hour, with the shifts to count in it
  columns: { key: string | number; shifts: Shift[]; className?: string }[]
  // Next to "Planned", e.g. the hours of the whole week
  totalLabel?: string
  // What the last row says about a column
  total: (shifts: Shift[]) => ReactNode
}

interface Props {
  // The element that scrolls sideways. Give the same ref to useTableDrag
  ref: RefObject<HTMLDivElement | null>
  roster: Roster
  currentUserId: string
  // A manager dragged a name to another place. `to` is the place between the rows: 0 is above the first one
  onMoveRow: (personId: string, to: number) => void
  columns: Columns
  // Below the number of people, above the names, e.g. the opening hours
  subtitle: string
  // The header cells next to it, one per column
  head: ReactNode
  // The cells of one person, next to their name. isYou: the row of the person who is logged in
  cells: (person: RosterPerson, isYou: boolean) => ReactNode
  // Only managers see them
  counts: Counts
}

// The roster as a table: a row per person, with their name on the left. When it is wider than the screen it scrolls
// sideways, and the names stay in place. Managers drag a name to give that row another place.
// Something in a cell that should stay readable while it scrolls can stick next to the names: `sticky left-(--sticky-left)`,
// and on the other side `right-(--sticky-right)`
export function RosterTable({ ref, roster, currentUserId, onMoveRow, columns, subtitle, head, cells, counts }: Props) {
  const { t } = useTranslation()
  const table = useRef<HTMLTableElement>(null)
  const rows = useRowDrag(table, onMoveRow)
  const { people, canManage } = roster

  return (
    <div ref={ref} className={scroller} style={stickyEdges}>
      <table
        ref={table}
        className="table-fixed border-collapse text-sm select-none"
        style={{
          // 100% is what you see. With 18 hours and 6 on the screen, the hours are 3 times as wide as that
          width: `calc(${NAME_WIDTH}px + (100% - ${NAME_WIDTH}px) * ${columns.count / columns.perScreen})`,
          minWidth: NAME_WIDTH + columns.count * columns.minWidth,
        }}
      >
        <thead className={headRows}>
          <tr className={cn('border-b', columnLines)}>
            <th className={cn(nameColumn, 'py-2 leading-tight font-medium')} style={{ width: NAME_WIDTH }}>
              <div className="leading-5">{t('roster.people', { count: people.length })}</div>
              <div className="truncate text-xs font-normal text-muted-foreground">{subtitle}</div>
            </th>
            {head}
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
                  columnLines,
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
                {cells(person, isYou)}
                <EndFade />
              </tr>
            )
          })}
        </tbody>

        {canManage && <CountRows {...counts} />}
      </table>
      <RowLine move={rows.preview} />
    </div>
  )
}

// Where a cell can stick, so it stays next to the names or the fade on the right
const stickyEdges = {
  '--sticky-left': `${NAME_WIDTH + FADE_WIDTH}px`,
  '--sticky-right': `${FADE_WIDTH}px`,
} as CSSProperties

// Drag something in the table, e.g. a shift. `table` is the ref you give RosterTable: near its side the table scrolls
// along, next to the names. personAt: the person of the row the mouse is in, or of the nearest row
export function useTableDrag<T extends object>(table: RefObject<HTMLDivElement | null>, onDrop: (result: T) => void) {
  const drag = useDrag<T>({ element: table, fixedLeft: NAME_WIDTH }, onDrop)

  function personAt(mouse: PointerEvent) {
    const rows = table.current!.querySelectorAll<HTMLElement>('tbody [data-person]')

    return nearest(rows, mouse, 'y')!.dataset.person!
  }

  return { preview: drag.preview, start: drag.start, personAt }
}

// Scrolls sideways, so this column is the first one you see next to the names
export function scrollToColumn(scroller: HTMLElement, column: number, columnCount: number) {
  const table = scroller.querySelector('table')!
  const columnWidth = (table.offsetWidth - NAME_WIDTH) / columnCount
  scroller.scrollLeft = column * columnWidth
}

function CountRows({ positions, columns, totalLabel, total }: Counts) {
  const { t } = useTranslation()

  return (
    <tfoot className={cn(headRows, 'border-t text-xs text-muted-foreground')}>
      {positions.map((position) => (
        <tr key={position.id} className={columnLines}>
          <th scope="row" className={cn(nameColumn, 'py-1.5 font-medium')}>
            <span className="flex items-center gap-2">
              <span className={cn('size-2 shrink-0 rounded-full', dotColors[position.color])} />
              <span className="truncate">{position.name}</span>
            </span>
          </th>
          {columns.map((column) => (
            <td key={column.key} className={cn('px-3 tabular-nums', column.className)}>
              {countPeople(column.shifts.filter((shift) => shift.position.id === position.id))}
            </td>
          ))}
          <EndFade />
        </tr>
      ))}
      <tr className={cn('border-t', columnLines)}>
        <th scope="row" className={cn(nameColumn, 'py-2.5 font-medium')}>
          {[t('roster.planned'), totalLabel].filter(Boolean).join(' · ')}
        </th>
        {columns.map((column) => (
          <td key={column.key} className={cn('px-3 tabular-nums', column.className)}>
            {total(column.shifts)}
          </td>
        ))}
        <EndFade />
      </tr>
    </tfoot>
  )
}

// The last cell of every row. It has no width: it only holds the fade on the right side of the screen,
// which shows that you can scroll
function EndFade() {
  return <td aria-hidden className="sticky right-0 z-20 w-0 p-0 sticky-end-fade" />
}

// The line that shows where the row you drag will go. It lies on top of the table, so the mouse goes through it
function RowLine({ move }: { move: RowMove | null }) {
  if (!move) return null

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-0 z-30 h-0.5 -translate-y-1/2 bg-primary"
      style={{ top: move.line, width: move.width }}
    />
  )
}
