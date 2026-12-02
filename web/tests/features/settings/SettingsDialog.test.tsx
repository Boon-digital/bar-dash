import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/lib/theme'
import { SettingsDialog } from '@/features/settings/SettingsDialog'

function renderSettings(onSectionChange = vi.fn()) {
  render(
    <ThemeProvider>
      <SettingsDialog section="appearance" onSectionChange={onSectionChange} />
    </ThemeProvider>,
  )

  return onSectionChange
}

describe('SettingsDialog', () => {
  it('changes the theme and mode straight away', async () => {
    renderSettings()

    // Kiwi is the label; the theme itself is still called supabase
    await userEvent.click(screen.getByRole('radio', { name: 'Kiwi' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }))

    expect(screen.getByRole('radio', { name: 'Kiwi' })).toBeChecked()
    expect(document.documentElement).toHaveAttribute('data-theme', 'supabase')
    expect(document.documentElement).toHaveClass('dark')
  })

  it('shows every theme, with the current one selected', () => {
    renderSettings()

    const themes = screen.getByRole('radiogroup', { name: 'Theme' })
    expect(themes).toHaveTextContent('Kiwi')
    expect(themes).toHaveTextContent('Tangerine')
    expect(screen.getByRole('radio', { name: 'Apricot' })).toBeChecked()
  })

  it('closes with the close button', async () => {
    const onSectionChange = renderSettings()

    await userEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onSectionChange).toHaveBeenCalledWith(undefined)
  })
})
