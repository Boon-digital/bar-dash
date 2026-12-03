import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithQueryClient, testUser } from '../../utils'
import { UsersPage } from '@/features/users/UsersPage'

function mockFetch(status: number, body: unknown) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body, { status })))
}

describe('UsersPage', () => {
  it('lists the users with how they log in', async () => {
    const me = testUser({ name: 'Ruben Boon', email: 'ruben@bardash.test', role: 'admin' })
    const anna = testUser({ lastProvider: null, hasPassword: true })
    mockFetch(200, { data: [anna, me] })

    renderWithQueryClient(<UsersPage currentUser={me} onOpen={vi.fn()} />)

    expect(await screen.findByText('Anna de Vries')).toBeInTheDocument()
    expect(screen.getByText('Never')).toBeInTheDocument()
    expect(screen.getByText('(you)')).toBeInTheDocument()
    expect(screen.getByText('Set')).toBeInTheDocument()
    expect(screen.getByText('Not set')).toBeInTheDocument()
  })

  it('opens a user when you click the row, or press Enter on it', async () => {
    const anna = testUser()
    const onOpen = vi.fn()
    mockFetch(200, { data: [anna] })
    renderWithQueryClient(<UsersPage currentUser={testUser({ role: 'admin' })} onOpen={onOpen} />)

    await userEvent.click(await screen.findByText('anna@bardash.test'))
    expect(onOpen).toHaveBeenCalledWith(anna.id)

    screen.getByRole('row', { name: /Anna de Vries/ }).focus()
    await userEvent.keyboard('{Enter}')
    expect(onOpen).toHaveBeenCalledTimes(2)
  })

  it('logs in as a user with the eye, without opening the row', async () => {
    const me = testUser({ name: 'Ruben Boon', email: 'ruben@bardash.test', role: 'developer' })
    const anna = testUser()
    const assign = vi.fn()
    const onOpen = vi.fn()
    vi.stubGlobal('location', { assign })
    mockFetch(200, { data: [anna, me] })
    renderWithQueryClient(<UsersPage currentUser={me} onOpen={onOpen} />)

    // Only for Anna: you cannot log in as a developer
    const eye = await screen.findByRole('button', { name: /^Log in as/ })
    expect(eye).toHaveAccessibleName('Log in as Anna de Vries')

    const fetchMock = vi.fn().mockImplementation(async () => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    await userEvent.click(eye)

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/'))
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/impersonate',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ userId: anna.id }) }),
    )

    eye.focus()
    await userEvent.keyboard('{Enter}')
    expect(onOpen).not.toHaveBeenCalled()
  })

  it('has no eye for an admin', async () => {
    mockFetch(200, { data: [testUser()] })
    renderWithQueryClient(<UsersPage currentUser={testUser({ role: 'admin' })} onOpen={vi.fn()} />)

    expect(await screen.findByText('Anna de Vries')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Log in as/ })).not.toBeInTheDocument()
  })

  it('shows the error when the list cannot be loaded', async () => {
    mockFetch(500, { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } })

    renderWithQueryClient(<UsersPage currentUser={testUser({ role: 'admin' })} onOpen={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load users')
  })
})
