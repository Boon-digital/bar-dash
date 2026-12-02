import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { mockMatchMedia } from './utils'
import { applyLanguage } from '@/lib/i18n'

// jsdom has no ResizeObserver, and some UI parts (e.g. popups that measure themselves) need one. This one does nothing
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// jsdom has no matchMedia. Pretend the computer is in light mode with a big screen
beforeEach(() => {
  mockMatchMedia(false)
})

afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  // The tests look for the English texts
  await applyLanguage('en')
  vi.unstubAllGlobals()
  localStorage.clear()
})
