// In pixels
export const NAME_WIDTH = 192
export const FADE_WIDTH = 32

// scroll-timeline: the fades follow the scroll.
// scroll-padding: Tab focus does not hide under the names or a fade
export const scroller =
  'relative overflow-x-auto rounded-lg border [scroll-timeline:--table-x_inline] scroll-pl-56 scroll-pr-8'

// --sticky-bg: the row color. A shadow, not a border: a border would scroll away
export const nameColumn =
  'sticky left-0 z-20 bg-(--sticky-bg) px-3 text-left shadow-[inset_-1px_0_var(--border)] sticky-start-fade'

export const columnLines = '[&>*:nth-child(n+3):not(:last-child)]:border-l'

export const headRows = 'bg-(--sticky-bg) [--sticky-bg:var(--sidebar)]'
export const bodyRows = '[--sticky-bg:var(--background)]'
export const yourRow = 'bg-(--sticky-bg) [--sticky-bg:color-mix(in_oklch,var(--accent)_50%,var(--background))]'
