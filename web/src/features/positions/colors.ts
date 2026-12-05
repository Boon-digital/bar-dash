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

// A shift in the roster. The border and the text, and apart from that the background: a draft does not have one
export const shiftColors: Record<PositionColor, string> = {
  blue: 'border-sky-700 text-sky-800 dark:border-sky-400 dark:text-sky-200',
  green: 'border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-200',
  violet: 'border-violet-700 text-violet-800 dark:border-violet-400 dark:text-violet-200',
  pink: 'border-pink-700 text-pink-800 dark:border-pink-400 dark:text-pink-200',
  teal: 'border-teal-600 text-teal-800 dark:border-teal-300 dark:text-teal-200',
  orange: 'border-orange-600 text-orange-800 dark:border-orange-400 dark:text-orange-200',
  dark: 'border-stone-800 text-stone-800 dark:border-stone-300 dark:text-stone-200',
}

export const shiftBackgrounds: Record<PositionColor, string> = {
  blue: 'bg-sky-100 dark:bg-sky-950',
  green: 'bg-emerald-100 dark:bg-emerald-950',
  violet: 'bg-violet-100 dark:bg-violet-950',
  pink: 'bg-pink-100 dark:bg-pink-950',
  teal: 'bg-teal-100 dark:bg-teal-950',
  orange: 'bg-orange-100 dark:bg-orange-950',
  dark: 'bg-stone-200 dark:bg-stone-800',
}
