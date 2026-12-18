import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { PageError, PageNotFound } from './components/states/RouteStates'
import { ApiError } from './lib/api'
import { currentUserQuery } from './lib/auth'
import './lib/i18n'
import { ThemeProvider } from './lib/theme'
import { routeTree } from './routeTree.gen'
import './index.css'

// 401: forget the user, and routes/_app.tsx sends you to the login page
function onApiError(error: Error) {
  if (error instanceof ApiError && error.status === 401) {
    queryClient.removeQueries({ queryKey: currentUserQuery.queryKey })
    void router.invalidate()
  }
}

// Tanstack query, holds and caches all data coming from the API to be accessed throughout the app
const queryClient = new QueryClient({
  // The who-is-logged-in query is handled by the route checks
  queryCache: new QueryCache({ onError: (error, query) => query.queryKey[0] !== 'auth' && onApiError(error) }),
  mutationCache: new MutationCache({ onError: onApiError }),
})

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultNotFoundComponent: PageNotFound,
  defaultErrorComponent: PageError,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
)
