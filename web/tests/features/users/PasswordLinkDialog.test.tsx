import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { testUser } from '../../utils'
import { PasswordLinkDialog } from '@/features/users/PasswordLinkDialog'

describe('PasswordLinkDialog', () => {
  it('shows the link and copies it', async () => {
    const user = userEvent.setup()
    const link = { url: 'http://localhost:5180/set-password#abc', expiresAt: '2026-10-30T20:00:00.000Z' }
    render(<PasswordLinkDialog user={testUser()} link={link} error={null} onClose={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Copy' }))

    expect(screen.getByLabelText('Password link')).toHaveValue(link.url)
    expect(await navigator.clipboard.readText()).toBe(link.url)
  })

  it('tells you an existing password keeps working', () => {
    render(<PasswordLinkDialog user={testUser({ hasPassword: true })} error={null} onClose={vi.fn()} />)

    expect(screen.getByRole('dialog')).toHaveTextContent('current password keeps working')
  })
})
