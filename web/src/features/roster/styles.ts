// Styles that more parts of the roster share

// Diagonal lines: someone can't work then. currentColor, so it fits with every theme
export const hatched =
  'bg-muted bg-[repeating-linear-gradient(135deg,transparent_0_5px,color-mix(in_oklch,currentColor_12%,transparent)_5px_6px)] text-muted-foreground'

// ---------- A table that can be wider than the screen ----------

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

// When the bar is closed: a closed day in the Week view, and the closed hours in the Day view
export const closedColor = 'bg-foreground/5'

// Every column after that has a line on its left, but the first one already has the line above
export const column = 'border-l [&:nth-child(2)]:border-l-0'

export const headRows = 'bg-(--sticky-bg) [--sticky-bg:var(--sidebar)]'
export const bodyRows = '[--sticky-bg:var(--background)]'
// The row of the person who is logged in
export const yourRow = 'bg-(--sticky-bg) [--sticky-bg:color-mix(in_oklch,var(--accent)_50%,var(--background))]'
