// Looks that both views and the cells share. The styles of the table itself are in table/styles.ts

// Diagonal lines: someone can't work then. currentColor, so it fits with every theme
export const hatched =
  'bg-muted bg-[repeating-linear-gradient(135deg,transparent_0_5px,color-mix(in_oklch,currentColor_12%,transparent)_5px_6px)] text-muted-foreground'

// When the bar is closed: a closed day in the Week view, and the closed hours in the Day view
export const closedColor = 'bg-foreground/5'
