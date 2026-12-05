import { useState } from 'react'
import { read, store } from '@/lib/storage'

// How many hours of the Day view fit on the screen. You scroll for the rest
export const zooms = [6, 12, 18] as const
export type Zoom = (typeof zooms)[number]

const ZOOM_KEY = 'bardash:roster-zoom'

// Remembered in this browser, like the theme: it depends on your screen
export function useZoom() {
  const [zoom, setZoom] = useState<Zoom>(() => zooms.find((option) => String(option) === read(ZOOM_KEY)) ?? 12)

  function change(next: Zoom) {
    store(ZOOM_KEY, String(next))
    setZoom(next)
  }

  return [zoom, change] as const
}
