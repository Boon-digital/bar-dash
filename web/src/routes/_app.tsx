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

// ?settings=appearance opens Settings on any page
const searchSchema = z.object({
  settings: z.enum(settingsSections).optional().catch(undefined),
})

// The "_" means: no extra part in the URL
export const Route = createFileRoute('/_app')({
  validateSearch: searchSchema,
  beforeLoad: async ({ context }) => {
    try {
      // ensureQueryData uses the tanstack query to see if we have the data but we basically just call currentUserQuery
      const user = await context.queryClient.ensureQueryData(currentUserQuery)
      await applyLanguage(user.language)

      return { user }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) throw redirect({ to: '/login' })

      throw error
    }
  },
  pendingMs: 0,
  pendingComponent: AppShellSkeleton,
  component: AppRoute,
})

function AppRoute() {
  const { user } = Route.useRouteContext()
  const me = useQuery({ ...currentUserQuery, refetchOnWindowFocus: 'always' })
  const currentUser = me.data ?? user
  const isSomeoneElse = currentUser.id !== user.id
  const { settings } = Route.useSearch()
  // Not Route.useNavigate(): that one starts from "/"
  const navigate = useNavigate()

  // All tabs share one login: impersonating in another tab reloads this one
  useEffect(() => {
    if (isSomeoneElse) window.location.reload()
  }, [isSomeoneElse])

  // Opening adds a history step, closing does not
  function changeSettings(section: SettingsSection | undefined) {
    void navigate({
      to: '.',
      search: (prev) => ({ ...prev, settings: section }),
      replace: settings !== undefined,
    })
  }

  return <AppLayout user={currentUser} settings={settings} onSettingsChange={changeSettings} />
}
