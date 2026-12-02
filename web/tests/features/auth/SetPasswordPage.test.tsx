import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithQueryClient, testUser } from '../../utils'
import { SetPasswordPage } from '@/features/auth/SetPasswordPage'

const owner = { email: 'anna@bardash.test', name: 'Anna de Vries' }

// First call: check the link. Second call: save the password
function mockApi(...responses: Response[]) {
  const fetch = vi.fn()
  for (const response of responses) fetch.mockResolvedValueOnce(response)
  vi.stubGlobal('fetch', fetch)

  return fetch
}

async function choosePassword(password: string, confirm: string) {
  await userEvent.type(await screen.findByLabelText('New password'), password)
  await userEvent.type(screen.getByLabelText('Repeat password'), confirm)
  await userEvent.click(screen.getByRole('button', { name: 'Save password and log in' }))
}

describe('SetPasswordPage', () => {
  it('says so when the link no longer works', async () => {
    const expired = { error: { code: 'NOT_FOUND', message: 'This link has expired or was already used' } }
    mockApi(Response.json(expired, { status: 404 }))

    renderWithQueryClient(<SetPasswordPage token="old-token" onDone={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Ask an admin for a new link')
  })

  it('checks that you typed the same password twice', async () => {
    const fetch = mockApi(Response.json(owner))
    renderWithQueryClient(<SetPasswordPage token="abc" onDone={vi.fn()} />)

    await choosePassword('my new password', 'my new pasword')

    expect(await screen.findByText('The passwords do not match')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('saves the password and logs you in', async () => {
    const user = testUser()
    const fetch = mockApi(Response.json(owner), Response.json(user))
    const onDone = vi.fn()
    renderWithQueryClient(<SetPasswordPage token="abc" onDone={onDone} />)

    expect(await screen.findByDisplayValue('anna@bardash.test')).toBeInTheDocument()
    await choosePassword('my new password', 'my new password')

    expect(onDone).toHaveBeenCalledWith(user)
    const [url, init] = fetch.mock.calls[1]!
    expect(url).toBe('/api/auth/password/set')
    expect(JSON.parse(init.body)).toEqual({ token: 'abc', password: 'my new password' })
  })
})
