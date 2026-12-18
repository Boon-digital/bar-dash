import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { mockMatchMedia } from './utils'
import { applyLanguage } from '@/lib/i18n'

// jsdom has no ResizeObserver
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// jsdom has no matchMedia: light mode, big screen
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
