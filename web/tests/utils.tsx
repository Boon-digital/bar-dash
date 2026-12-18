import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import { vi } from 'vitest'
import type { User } from '@bardash/shared'

// matches = true: dark mode / phone-sized
export function mockMatchMedia(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )
}

// No retries, so a failing request fails at once
export function renderWithQueryClient(ui: ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>)
}

// Links need a router. jsdom can't scroll
export function renderWithRouter(ui: ReactNode, path = '/') {
  vi.stubGlobal('scrollTo', vi.fn())
  const router = createRouter({
    routeTree: createRootRoute({ component: () => ui }),
    history: createMemoryHistory({ initialEntries: [path] }),
  })

  return renderWithQueryClient(<RouterProvider router={router} />)
}

export function testUser(overrides: Partial<User> = {}): User {
  return {
    id: crypto.randomUUID(),
    email: 'anna@bardash.test',
    name: 'Anna de Vries',
    role: 'user',
    lastProvider: 'google',
    language: null,
    hasPassword: false,
    createdAt: '2026-01-15T09:00:00.000Z',
    ...overrides,
  }
}
