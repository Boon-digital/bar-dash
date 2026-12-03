import { createFileRoute, redirect } from '@tanstack/react-router'

// The start page is the roster, because every role may see it
export const Route = createFileRoute('/_app/')({
  beforeLoad: () => {
    throw redirect({ to: '/roster' })
  },
})
