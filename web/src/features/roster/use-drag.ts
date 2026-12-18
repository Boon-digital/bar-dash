import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'

// Fewer pixels = a click: a hand is never perfectly still
const MIN_DISTANCE = 5

// 'nothing': same place. 'blocked': can't go here
export type DragResult<T> = T | 'nothing' | 'blocked'

// `fixedLeft`: pixels on the left that stay in place, e.g. sticky names
export type Scroller = 'window' | { element: RefObject<HTMLElement | null>; fixedLeft: number }

type Cursor = 'grabbing' | 'ew-resize'

export function useDrag<T extends object>(scroller: Scroller, onDrop: (result: T) => void) {
  const [preview, setPreview] = useState<T | null>(null)
  const stopListening = useRef<() => void>(undefined)

  // The page can disappear while dragging
  useEffect(() => () => stopListening.current?.(), [])

  // Runs again after every move and scroll, so always measure fresh
  function start(
    event: ReactPointerEvent,
    toResult: (mouse: PointerEvent) => DragResult<T>,
    cursor: Cursor = 'grabbing',
  ) {
    // A finger scrolls the page. Only the left mouse button
    if (event.pointerType !== 'mouse' || event.button !== 0) return

    // The side is inside the shift, inside the row: only the first counts
    event.stopPropagation()
    const pressed = { x: event.clientX, y: event.clientY }
    let mouse = event.nativeEvent
    let state: 'pressed' | 'dragging' | 'cancelled' = 'pressed'
    let result: DragResult<T> = 'nothing'

    function update() {
      result = toResult(mouse)
      setPreview(typeof result === 'object' ? result : null)
      // On <html>, not React: the cursor must apply everywhere
      document.documentElement.dataset.drag = result === 'blocked' ? 'not-allowed' : cursor
    }

    function onMove(next: PointerEvent) {
      mouse = next
      const distance = Math.hypot(mouse.clientX - pressed.x, mouse.clientY - pressed.y)

      if (state === 'cancelled' || (state === 'pressed' && distance < MIN_DISTANCE)) return

      state = 'dragging'
      update()
    }

    // The mouse stays, but something else is below it now
    function onScroll() {
      if (state === 'dragging') update()
    }

    function scrollAtSide() {
      if (signal.aborted) return

      // The scroll event does the rest
      if (state === 'dragging') scrollTowards()

      requestAnimationFrame(scrollAtSide)
    }

    function scrollTowards() {
      if (scroller === 'window') {
        const step = scrollStep(mouse.clientY, pressed.y, 0, window.innerHeight)

        if (step !== 0) window.scrollBy(0, step)

        return
      }

      const element = scroller.element.current

      if (!element) return

      const { left, right } = element.getBoundingClientRect()
      element.scrollLeft += scrollStep(mouse.clientX, pressed.x, left + scroller.fixedLeft, right)
    }

    function onKey(key: KeyboardEvent) {
      if (key.key !== 'Escape') return

      state = 'cancelled'
      setPreview(null)
      delete document.documentElement.dataset.drag
    }

    function onUp() {
      stopListening.current?.()
      setPreview(null)

      if (state === 'pressed') return

      ignoreNextClick()

      if (state === 'dragging' && typeof result === 'object') onDrop(result)
    }

    // The browser takes over, e.g. another window opens
    function onCancel() {
      state = 'cancelled'
      onUp()
    }

    // One AbortController removes all listeners
    const controller = new AbortController()
    const { signal } = controller
    stopListening.current = () => {
      controller.abort()
      delete document.documentElement.dataset.drag
    }
    window.addEventListener('pointermove', onMove, { signal })
    window.addEventListener('pointerup', onUp, { signal })
    window.addEventListener('pointercancel', onCancel, { signal })
    window.addEventListener('keydown', onKey, { signal })
    // capture: scroll events don't bubble up to the window
    window.addEventListener('scroll', onScroll, { signal, capture: true })
    requestAnimationFrame(scrollAtSide)
  }

  return { preview, start }
}

const SIDE = 48
const FASTEST = 10

// Faster closer to the side. Only when moving toward it, or a shift already there scrolls on pickup
export function scrollStep(x: number, pressedX: number, left: number, right: number) {
  const toLeft = left + SIDE - x
  const toRight = x - (right - SIDE)

  if (toLeft > 0 && x < pressedX) return -Math.min(1, toLeft / SIDE) * FASTEST

  if (toRight > 0 && x > pressedX) return Math.min(1, toRight / SIDE) * FASTEST

  return 0
}

// After letting go the browser also sends a click, which would open a second dialog
function ignoreNextClick() {
  const controller = new AbortController()
  window.addEventListener('click', (event) => event.stopImmediatePropagation(), {
    capture: true,
    signal: controller.signal,
  })
  setTimeout(() => controller.abort())
}

export function nearest(elements: Iterable<HTMLElement>, mouse: PointerEvent, direction: 'x' | 'y') {
  let best: HTMLElement | undefined
  let bestDistance = Infinity

  for (const element of elements) {
    const box = element.getBoundingClientRect()
    const distance =
      direction === 'x'
        ? Math.max(box.left - mouse.clientX, mouse.clientX - box.right, 0)
        : Math.max(box.top - mouse.clientY, mouse.clientY - box.bottom, 0)

    if (distance < bestDistance) {
      best = element
      bestDistance = distance
    }
  }

  return best
}
