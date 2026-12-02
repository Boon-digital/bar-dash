import * as React from 'react'

const MOBILE_BREAKPOINT = 768
const mobileQuery = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

// Changed from the shadcn version: useSyncExternalStore instead of setState in an effect,
// so there is no extra render and the lint rule react-hooks/set-state-in-effect is happy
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
