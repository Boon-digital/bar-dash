import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithRouter, testUser } from '../../utils'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { SidebarProvider } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'

function renderSidebar(role: 'admin' | 'user') {
  renderWithRouter(
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar user={testUser({ role })} onOpenSettings={vi.fn()} />
      </SidebarProvider>
    </TooltipProvider>,
  )
}

describe('AppSidebar', () => {
  it('shows everything to an admin', async () => {
    renderSidebar('admin')

    for (const title of ['Staff', 'Roster', 'Availability', 'People', 'Admin', 'Company']) {
      expect(await screen.findByText(title)).toBeInTheDocument()
    }
  })

  it('only shows the roster to a user', async () => {
    renderSidebar('user')

    expect(await screen.findByText('Roster')).toBeInTheDocument()

    for (const title of ['Availability', 'People', 'Admin', 'Company']) {
      expect(screen.queryByText(title)).not.toBeInTheDocument()
    }
  })
})
