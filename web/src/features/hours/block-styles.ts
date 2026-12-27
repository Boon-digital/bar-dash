// The look of one block in a week, shared by the roster and the hours

// In pixels. Every block is this high
export const BLOCK_HEIGHT = 44

// clip, not hidden: hidden breaks the sticky parts inside
export const blockLook = '@container flex overflow-clip rounded-md px-2 text-left text-xs leading-tight'

// Someone can't work, or the bar is closed
export const hatched =
  'bg-muted bg-[repeating-linear-gradient(135deg,transparent_0_5px,color-mix(in_oklch,currentColor_12%,transparent)_5px_6px)] text-muted-foreground'

// Someone can work, the bar is open, or something is done
export const positiveColors =
  'border-emerald-700 bg-emerald-100 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-950 dark:text-emerald-200'
