import { createFileRoute, redirect } from '@tanstack/react-router'

// /company itself has nothing to show, so open the first tab
export const Route = createFileRoute('/_app/company/')({
  beforeLoad: () => {
    throw redirect({ to: '/company/details', replace: true })
  },
})
