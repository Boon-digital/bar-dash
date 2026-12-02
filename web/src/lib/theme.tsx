import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { defaultTheme, themes } from '@/themes'

export const modes = ['light', 'dark', 'system'] as const
export type Mode = (typeof modes)[number]

// Also used in public/theme-init.js, which sets the theme and mode before React starts
const MODE_KEY = 'bardash:mode'
const THEME_KEY = 'bardash:theme'

// Two separate choices: the theme (colours, font, radius) and the mode (light or dark)
interface ThemeContextValue {
  theme: string
  setTheme: (theme: string) => void
  mode: Mode
  resolvedMode: 'light' | 'dark'
  setMode: (mode: Mode) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState(readStoredTheme)
  const [mode, setModeState] = useState<Mode>(readStoredMode)
  const systemIsDark = useSystemIsDark()
  const resolvedMode = mode === 'system' ? (systemIsDark ? 'dark' : 'light') : mode

  // The theme files in src/themes/ match on this attribute: [data-theme='claude']
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedMode === 'dark')
  }, [resolvedMode])

  const setTheme = useCallback((next: string) => {
    store(THEME_KEY, next)
    setThemeState(next)
  }, [])

  const setMode = useCallback((next: Mode) => {
    store(MODE_KEY, next)
    setModeState(next)
  }, [])

  const value = useMemo(
    () => ({ theme, setTheme, mode, resolvedMode, setMode }),
    [theme, setTheme, mode, resolvedMode, setMode],
  )

  return <ThemeContext value={value}>{children}</ThemeContext>
}

export function useTheme() {
  const context = useContext(ThemeContext)

  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>')

  return context
}

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Not remembered, but it still works for this visit
  }
}

function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function readStoredMode(): Mode {
  const stored = read(MODE_KEY)

  return modes.find((m) => m === stored) ?? 'system'
}

// A theme that no longer exists (e.g. removed) falls back to the default theme
function readStoredTheme() {
  const stored = read(THEME_KEY)

  return themes.find((t) => t.name === stored)?.name ?? defaultTheme
}

// Follows the light/dark setting of the computer, also when it changes while the app is open
const darkQuery = '(prefers-color-scheme: dark)'
function useSystemIsDark() {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(darkQuery)
      media.addEventListener('change', onChange)

      return () => media.removeEventListener('change', onChange)
    },
    () => window.matchMedia(darkQuery).matches,
  )
}
