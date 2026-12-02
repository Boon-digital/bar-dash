import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithQueryClient, testUser } from '../../utils'
import { InviteUserDialog } from '@/features/users/InviteUserDialog'

async function openDialog() {
  renderWithQueryClient(<InviteUserDialog />)
  await userEvent.click(screen.getByRole('button', { name: 'Invite user' }))

  return screen.getByRole('dialog')
}

describe('InviteUserDialog', () => {
  it('checks the form before anything is sent', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    await openDialog()

    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email')
    await userEvent.click(screen.getByRole('button', { name: 'Invite' }))

    expect(await screen.findByText('Name is required')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('sends the invite and closes', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json(testUser(), { status: 201 }))
    vi.stubGlobal('fetch', fetch)
    await openDialog()

    await userEvent.type(screen.getByLabelText('Email'), ' Anna@BarDash.test ')
    await userEvent.type(screen.getByLabelText('Name'), 'Anna de Vries')
    await userEvent.click(screen.getByRole('button', { name: 'Invite' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const [url, init] = fetch.mock.calls[0]!
    expect(url).toBe('/api/users')
    expect(JSON.parse(init.body)).toEqual({ email: 'anna@bardash.test', name: 'Anna de Vries', role: 'user' })
  })

  it('shows it at the email field when the user already exists', async () => {
    const conflict = { error: { code: 'CONFLICT', message: 'This user already exists' } }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(conflict, { status: 409 })))
    await openDialog()

    await userEvent.type(screen.getByLabelText('Email'), 'anna@bardash.test')
    await userEvent.type(screen.getByLabelText('Name'), 'Anna')
    await userEvent.click(screen.getByRole('button', { name: 'Invite' }))

    expect(await screen.findByText('This user already exists')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })
})
