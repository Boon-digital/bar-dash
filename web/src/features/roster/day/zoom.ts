import { useStoredState } from '@/lib/storage'

// How many hours of the Day view fit on the screen. You scroll for the rest
export const zooms = [6, 12, 18] as const
export type Zoom = (typeof zooms)[number]

// Remembered in this browser, like the theme: it depends on your screen
export function useZoom() {
  return useStoredState<Zoom>('bardash:roster-zoom', 12, (stored) => zooms.find((option) => option === stored))
}
