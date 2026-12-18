import * as React from 'react'

const MOBILE_BREAKPOINT = 768
const mobileQuery = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

// Changed from shadcn: useSyncExternalStore, so no extra render
export function useIsMobile() {
  return React.useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(mobileQuery)
      mql.addEventListener('change', onChange)

      return () => mql.removeEventListener('change', onChange)
    },
    () => window.matchMedia(mobileQuery).matches,
  )
}
