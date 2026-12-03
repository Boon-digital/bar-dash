import type { PositionColor } from '@bardash/shared'

// How each color looks: a darker version on a light page, and a lighter one in dark mode.
// A new color: add it to positionColorEnum in shared/src/db/positions.ts, and TypeScript asks for it here
export const dotColors: Record<PositionColor, string> = {
  blue: 'bg-sky-700 dark:bg-sky-400',
  green: 'bg-emerald-700 dark:bg-emerald-400',
  violet: 'bg-violet-700 dark:bg-violet-400',
  pink: 'bg-pink-700 dark:bg-pink-400',
  teal: 'bg-teal-600 dark:bg-teal-300',
  orange: 'bg-orange-600 dark:bg-orange-400',
  dark: 'bg-stone-800 dark:bg-stone-300',
}
