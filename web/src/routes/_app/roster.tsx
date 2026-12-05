import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { RosterPage } from '@/features/roster/RosterPage'
import { requirePermission } from '@/lib/auth'

// /roster is this week, /roster?view=day&date=2026-12-04 is that day.
// catch: with a typo in the address you just get the normal page
const searchSchema = z.object({
  view: z.enum(['day']).optional().catch(undefined),
  date: z.iso.date().optional().catch(undefined),
})

export const Route = createFileRoute('/_app/roster')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => requirePermission(context.user, 'roster.view'),
  component: RosterRoute,
})

function RosterRoute() {
  const { user } = Route.useRouteContext()
  const { view, date } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  return (
    <RosterPage
      currentUser={user}
      view={view ?? 'week'}
      date={date}
      onNavigate={(next) =>
        void navigate({
          search: (previous) => ({ ...previous, date: next.date, view: next.view === 'day' ? 'day' : undefined }),
          // Stay where you scrolled to
          resetScroll: false,
        })
      }
    />
  )
}
