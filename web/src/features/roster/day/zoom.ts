import { useStoredState } from '@/lib/storage'

export const zooms = [6, 12, 18] as const
export type Zoom = (typeof zooms)[number]

export function useZoom() {
  return useStoredState<Zoom>('bardash:roster-zoom', 12, (stored) => zooms.find((option) => option === stored))
}
