import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { useDrag } from '../use-drag'

// Where a row goes when you let go. `to` is the place between the rows (see moveRow), `line` where you see that,
// in pixels from the top of the table, and `width` how wide the table is
export interface RowMove {
  personId: string
  to: number
  line: number
  width: number
}

// Drag a name up or down to give that row another place. The Week and the Day view both use it.
// The window scrolls along when you get near its top or bottom
export function useRowDrag(table: RefObject<HTMLTableElement | null>, onMove: (personId: string, to: number) => void) {
  const drag = useDrag<RowMove>('window', (move) => onMove(move.personId, move.to))

  function start(event: ReactPointerEvent, personId: string) {
    drag.start(event, (mouse) => {
      const rows = [...table.current!.querySelectorAll<HTMLElement>('tbody [data-person]')]
      const boxes = rows.map((row) => row.getBoundingClientRect())
      // The place between two rows that is closest to the mouse: how many rows have their middle above it
      const to = boxes.filter((box) => box.top + box.height / 2 < mouse.clientY).length
      const from = rows.findIndex((row) => row.dataset.person === personId)

      // Just above or below its own row is the place where it already is
      if (to === from || to === from + 1) return 'nothing'

      const tableBox = table.current!.getBoundingClientRect()
      const line = (to < boxes.length ? boxes[to]!.top : boxes.at(-1)!.bottom) - tableBox.top

      return { personId, to, line, width: tableBox.width }
    })
  }

  return { preview: drag.preview, start }
}
