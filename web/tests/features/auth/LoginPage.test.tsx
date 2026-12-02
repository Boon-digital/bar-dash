import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { testUser } from '../../utils'
import { LoginPage } from '@/features/auth/LoginPage'

async function logInWithPassword() {
  await userEvent.type(screen.getByLabelText('Email'), 'anna@bardash.test')
  await userEvent.type(screen.getByLabelText('Password'), 'correct horse battery')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
}

describe('LoginPage', () => {
  it('links to the Google and Microsoft login of the API', () => {
    render(<LoginPage onLoggedIn={vi.fn()} />)

    expect(screen.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute('href', '/api/auth/google')
    expect(screen.getByRole('link', { name: 'Continue with Microsoft' })).toHaveAttribute('href', '/api/auth/microsoft')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('explains what to do when you are not invited', () => {
    render(<LoginPage error="no-access" onLoggedIn={vi.fn()} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Ask an admin to add you')
  })

  it('logs you in with email and password', async () => {
    const user = testUser()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(user)))
    const onLoggedIn = vi.fn()
    render(<LoginPage onLoggedIn={onLoggedIn} />)

    await logInWithPassword()

    expect(onLoggedIn).toHaveBeenCalledWith(user)
  })

  it('shows the message when the password is wrong', async () => {
    const wrong = { error: { code: 'UNAUTHORIZED', message: 'Email or password is incorrect' } }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(wrong, { status: 401 })))
    const onLoggedIn = vi.fn()
    render(<LoginPage onLoggedIn={onLoggedIn} />)

    await logInWithPassword()

    expect(await screen.findByText('Email or password is incorrect')).toBeInTheDocument()
    expect(onLoggedIn).not.toHaveBeenCalled()
  })
})
