import { createFileRoute } from '@tanstack/react-router'
import { PositionsTab } from '@/features/positions/PositionsTab'

export const Route = createFileRoute('/_app/company/positions')({
  component: PositionsTab,
})
