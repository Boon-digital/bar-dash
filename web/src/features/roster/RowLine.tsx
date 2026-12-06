import type { RowMove } from './use-row-drag'

// The line that shows where the row you drag will go. It lies on top of the table, so the mouse goes through it
export function RowLine({ move }: { move: RowMove | null }) {
  if (!move) return null

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-0 z-30 h-0.5 -translate-y-1/2 bg-primary"
      style={{ top: move.line, width: move.width }}
    />
  )
}
