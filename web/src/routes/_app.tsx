import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { AppLayout } from '@/components/layout/AppLayout'
import { AppShellSkeleton } from '@/components/layout/AppShellSkeleton'
import { settingsSections, type SettingsSection } from '@/features/settings/SettingsDialog'
import { ApiError } from '@/lib/api'
import { currentUserQuery } from '@/lib/auth'
import { applyLanguage } from '@/lib/i18n'

// ?settings=appearance opens Settings on every page, so you can link to it and it stays open after reloading
const searchSchema = z.object({
  settings: z.enum(settingsSections).optional().catch(undefined),
})

// Every page inside routes/_app/ requires a login. The "_" means: no extra part in the URL
export const Route = createFileRoute('/_app')({
  validateSearch: searchSchema,
  beforeLoad: async ({ context }) => {
    try {
      // Pages below can read the user with Route.useRouteContext()
      // ensureQueryData uses the tanstack query to see if we have the data but we basicly just call currentUserQuery
      const user = await context.queryClient.ensureQueryData(currentUserQuery)
      // Before the page is drawn, so you never see a flash of the wrong language
      await applyLanguage(user.language)

      return { user }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) throw redirect({ to: '/login' })

      throw error
    }
  },
  // Show the skeleton straight away while we check the login, instead of an empty page
  pendingMs: 0,
  pendingComponent: AppShellSkeleton,
  component: AppRoute,
})

function AppRoute() {
  const { user } = Route.useRouteContext()
  // Asks again who you are when you come back to this tab
  const me = useQuery({ ...currentUserQuery, refetchOnWindowFocus: 'always' })
  const currentUser = me.data ?? user
  const isSomeoneElse = currentUser.id !== user.id
  const { settings } = Route.useSearch()
  // Not Route.useNavigate(): that one starts from "/" (this layout has no path of its own), not from this page
  const navigate = useNavigate()

  // All tabs share one login. Logged in as someone else in another tab? Then this page still shows the old user,
  // so load it again
  useEffect(() => {
    if (isSomeoneElse) window.location.reload()
  }, [isSomeoneElse])

  // Opening adds a step to the history (Back closes it again); closing or switching parts does not
  function changeSettings(section: SettingsSection | undefined) {
    void navigate({
      to: '.',
      search: (prev) => ({ ...prev, settings: section }),
      replace: settings !== undefined,
    })
  }

  return <AppLayout user={currentUser} settings={settings} onSettingsChange={changeSettings} />
}
