import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'

// With fewer pixels than this it is a click: your hand is never perfectly still
const MIN_DISTANCE = 5

// What it means if you let go here: a result, 'nothing' (it is still in the same place) or 'blocked' (it can't go here)
export type DragResult<T> = T | 'nothing' | 'blocked'

// What scrolls when you drag something to its side. 'window' is the page, up and down. Or an element that scrolls
// sideways: `fixedLeft` is how many pixels on its left stay in place (e.g. names that stick), so it scrolls next to them
export type Scroller = 'window' | { element: RefObject<HTMLElement | null>; fixedLeft: number }

// The mouse while you drag: grabbing to move something, ew-resize to make it longer or shorter.
// Over a place where it can't go it becomes not-allowed, so you see why nothing happens
type Cursor = 'grabbing' | 'ew-resize'

// Follows the mouse from the moment you press until you let go. Moving, resizing and drawing all use it.
// T is what you get when you let go, e.g. the new place of a shift
export function useDrag<T extends object>(scroller: Scroller, onDrop: (result: T) => void) {
  // What you would get if you let go now, so the view can already show it
  const [preview, setPreview] = useState<T | null>(null)
  const stopListening = useRef<() => void>(undefined)

  // The page can disappear while you are dragging
  useEffect(() => () => stopListening.current?.(), [])

  // Use it as onPointerDown. toResult: what does it mean if the mouse is here?
  // It runs again after every movement and scroll, so always ask the browser where things are now
  function start(
    event: ReactPointerEvent,
    toResult: (mouse: PointerEvent) => DragResult<T>,
    cursor: Cursor = 'grabbing',
  ) {
    // With a finger the same movement scrolls the page. And only the left button of the mouse
    if (event.pointerType !== 'mouse' || event.button !== 0) return

    // The side of a shift is in the shift, and the shift is in the row: only the first one counts
    event.stopPropagation()
    const pressed = { x: event.clientX, y: event.clientY }
    let mouse = event.nativeEvent
    let state: 'pressed' | 'dragging' | 'cancelled' = 'pressed'
    let result: DragResult<T> = 'nothing'

    function update() {
      result = toResult(mouse)
      setPreview(typeof result === 'object' ? result : null)
      // On <html> and not in React: the cursor has to be the same everywhere, also outside the table (see index.css)
      document.documentElement.dataset.drag = result === 'blocked' ? 'not-allowed' : cursor
    }

    function onMove(next: PointerEvent) {
      mouse = next
      const distance = Math.hypot(mouse.clientX - pressed.x, mouse.clientY - pressed.y)

      if (state === 'cancelled' || (state === 'pressed' && distance < MIN_DISTANCE)) return

      state = 'dragging'
      update()
    }

    // The mouse stays where it is, but there is something else below it now
    function onScroll() {
      if (state === 'dragging') update()
    }

    // Runs before every time the browser draws the screen, about 60 times per second
    function scrollAtSide() {
      if (signal.aborted) return

      // Scrolling also sends a scroll event, so onScroll does the rest
      if (state === 'dragging') scrollTowards()

      requestAnimationFrame(scrollAtSide)
    }

    // The page up and down, or an element sideways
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

      // Just a click: then the onClick of the shift or the cell does its work
      if (state === 'pressed') return

      ignoreNextClick()

      if (state === 'dragging' && typeof result === 'object') onDrop(result)
    }

    // The browser takes over, e.g. because another window opens
    function onCancel() {
      state = 'cancelled'
      onUp()
    }

    // One controller removes all of them at once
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
    // capture: a scroll event does not go up to the window by itself
    window.addEventListener('scroll', onScroll, { signal, capture: true })
    requestAnimationFrame(scrollAtSide)
  }

  return { preview, start }
}

// How close to the side it starts to scroll, and how many pixels it scrolls each time when you are all the way there
const SIDE = 48
const FASTEST = 10

// The closer to the side, the faster. Only when you moved to that side: otherwise a shift that is already there would
// start to scroll as soon as you pick it up
export function scrollStep(x: number, pressedX: number, left: number, right: number) {
  const toLeft = left + SIDE - x
  const toRight = x - (right - SIDE)

  if (toLeft > 0 && x < pressedX) return -Math.min(1, toLeft / SIDE) * FASTEST

  if (toRight > 0 && x > pressedX) return Math.min(1, toRight / SIDE) * FASTEST

  return 0
}

// After letting go the browser also sends a click. Without this, that would open a second dialog
function ignoreNextClick() {
  const controller = new AbortController()
  window.addEventListener('click', (event) => event.stopImmediatePropagation(), {
    capture: true,
    signal: controller.signal,
  })
  // The click comes right away. After that, clicks count again
  setTimeout(() => controller.abort())
}

// The row or column that the mouse is in. Outside the table it is the nearest one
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
