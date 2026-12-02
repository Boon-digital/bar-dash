import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ImpersonationBanner } from '@/components/layout/ImpersonationBanner'

describe('ImpersonationBanner', () => {
  it('shows who you are logged in as, and takes you back to the users when you stop', async () => {
    const assign = vi.fn()
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('location', { assign })
    vi.stubGlobal('fetch', fetchMock)
    render(<ImpersonationBanner name="Anna de Vries" />)

    expect(screen.getByRole('status')).toHaveTextContent('You are logged in as Anna de Vries')
    await userEvent.click(screen.getByRole('button', { name: 'Stop' }))

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/users'))
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/impersonate', expect.objectContaining({ method: 'DELETE' }))
  })
})
