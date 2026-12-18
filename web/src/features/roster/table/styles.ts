// The styles of the roster table. Only for the files in this folder: the views don't need to know them

// In pixels. The column with the names, and the fade next to it (sticky-start-fade in index.css)
export const NAME_WIDTH = 192
export const FADE_WIDTH = 32

// The element around the table. relative: for the line when you drag a name (RowLine).
// scroll-timeline: the fades follow how far it is scrolled.
// scroll-padding: something you reach with the Tab key does not stop below the names or a fade
export const scroller =
  'relative overflow-x-auto rounded-lg border [scroll-timeline:--table-x_inline] scroll-pl-56 scroll-pr-8'

// The column with the names stays in place when the table scrolls. It needs a solid background, or you see through it.
// --sticky-bg is the color of the row: every part of the table and your own row set it.
// The shadow is the line on its right, because a normal border would scroll away
export const nameColumn =
  'sticky left-0 z-20 bg-(--sticky-bg) px-3 text-left shadow-[inset_-1px_0_var(--border)] sticky-start-fade'

// For a row: a line on the left of every column. Not on the first one after the names, because the names already
// have a line on their right. And not on the fade at the end
export const columnLines = '[&>*:nth-child(n+3):not(:last-child)]:border-l'

export const headRows = 'bg-(--sticky-bg) [--sticky-bg:var(--sidebar)]'
export const bodyRows = '[--sticky-bg:var(--background)]'
// The row of the person who is logged in
export const yourRow = 'bg-(--sticky-bg) [--sticky-bg:color-mix(in_oklch,var(--accent)_50%,var(--background))]'
