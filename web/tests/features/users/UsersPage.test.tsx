import { screen } from '@testing-library/react'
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

    renderWithQueryClient(<UsersPage currentUser={me} />)

    expect(await screen.findByText('Anna de Vries')).toBeInTheDocument()
    expect(screen.getByText('Never')).toBeInTheDocument()
    expect(screen.getByText('(you)')).toBeInTheDocument()
    expect(screen.getByText('Set')).toBeInTheDocument()
    expect(screen.getByText('Not set')).toBeInTheDocument()
  })

  it('shows the error when the list cannot be loaded', async () => {
    mockFetch(500, { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } })

    renderWithQueryClient(<UsersPage currentUser={testUser({ role: 'admin' })} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load users')
  })
})
