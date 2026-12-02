import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { mockMatchMedia } from '../utils'
import { ThemeProvider, useTheme } from '@/lib/theme'

function ThemeSwitcher() {
  const { theme, setTheme, mode, resolvedMode, setMode } = useTheme()

  return (
    <>
      <p>
        {theme}: {mode} → {resolvedMode}
      </p>
      <button onClick={() => setMode('dark')}>Dark</button>
      <button onClick={() => setTheme('supabase')}>Supabase</button>
    </>
  )
}

function renderTheme() {
  return render(
    <ThemeProvider>
      <ThemeSwitcher />
    </ThemeProvider>,
  )
}

describe('ThemeProvider', () => {
  it('starts with the default theme and follows the computer setting', () => {
    mockMatchMedia(true)

    renderTheme()

    expect(screen.getByText('claude: system → dark')).toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('data-theme', 'claude')
    expect(document.documentElement).toHaveClass('dark')
  })

  it('remembers the theme and mode you choose', async () => {
    renderTheme()

    await userEvent.click(screen.getByRole('button', { name: 'Supabase' }))
    await userEvent.click(screen.getByRole('button', { name: 'Dark' }))

    expect(document.documentElement).toHaveAttribute('data-theme', 'supabase')
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem('bardash:theme')).toBe('supabase')
    expect(localStorage.getItem('bardash:mode')).toBe('dark')
  })

  it('uses the stored choices, also when the computer is in dark mode', () => {
    localStorage.setItem('bardash:theme', 'darkmatter')
    localStorage.setItem('bardash:mode', 'light')
    mockMatchMedia(true)

    renderTheme()

    expect(screen.getByText('darkmatter: light → light')).toBeInTheDocument()
    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('falls back to the default theme when the stored one no longer exists', () => {
    localStorage.setItem('bardash:theme', 'removed-theme')

    renderTheme()

    expect(document.documentElement).toHaveAttribute('data-theme', 'claude')
  })
})
