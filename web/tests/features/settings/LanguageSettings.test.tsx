import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithQueryClient, testUser } from '../../utils'
import { LanguageSettings } from '@/features/settings/LanguageSettings'

describe('LanguageSettings', () => {
  it('saves your language and switches the app straight away', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(testUser({ language: 'nl' })))
    vi.stubGlobal('fetch', fetchMock)
    renderWithQueryClient(<LanguageSettings />)

    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: 'Nederlands' }))

    expect(await screen.findByRole('heading', { name: 'Taal' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Nederlands' })).toBeChecked()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/me',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ language: 'nl' }) }),
    )
  })

  it('keeps the old language when saving fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    renderWithQueryClient(<LanguageSettings />)

    await userEvent.click(screen.getByRole('radio', { name: 'Nederlands' }))

    expect(screen.getByRole('heading', { name: 'Language' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked()
  })
})
