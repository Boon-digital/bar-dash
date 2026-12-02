import { describe, expect, it } from 'vitest'
import { themeLabel, themeToCss, tweakcnThemeSchema, webFonts, type TweakcnTheme } from '../../scripts/theme-css.ts'

// A small version of what tweakcn sends
const theme: TweakcnTheme = {
  name: 'ocean',
  cssVars: {
    light: {
      background: 'oklch(1 0 0)',
      primary: 'oklch(0.6 0.1 240)',
      'font-sans': 'Outfit, sans-serif',
      'font-mono': 'ui-monospace, monospace',
      radius: '0.5rem',
      spacing: '0.3rem',
      'shadow-color': '#000000',
      'shadow-sm': '0px 1px 3px 0px hsl(0 0% 0% / 0.17)',
      'tracking-normal': '0.025em',
    },
    dark: { background: 'oklch(0.2 0 0)', primary: 'oklch(0.7 0.1 240)' },
  },
}

const outfit = { family: 'Outfit', packageName: '@fontsource-variable/outfit', cssFamily: 'Outfit Variable' }

describe('themeToCss', () => {
  it('puts light and dark under the name of the theme', () => {
    const css = themeToCss(theme, [outfit])

    expect(css).toContain("[data-theme='ocean'] {\n  --tracking-normal: 0.025em;\n  --background: oklch(1 0 0);")
    expect(css).toContain(".dark [data-theme='ocean'],\n[data-theme='ocean'].dark {\n  --background: oklch(0.2 0 0);")
    expect(css).toContain('--shadow-sm: 0px 1px 3px 0px hsl(0 0% 0% / 0.17);')
  })

  it('keeps the spacing the same for every theme and skips the shadow inputs', () => {
    const css = themeToCss(theme, [outfit])

    expect(css).not.toContain('--spacing')
    expect(css).not.toContain('--shadow-color')
  })

  it('loads the font and uses its Fontsource name', () => {
    const css = themeToCss(theme, [outfit])

    expect(css).toContain("@import '@fontsource-variable/outfit';")
    expect(css).toContain("--font-sans: 'Outfit Variable', Outfit, sans-serif;")
    expect(css).toContain('--font-mono: ui-monospace, monospace;')
  })
})

describe('webFonts', () => {
  it('only lists fonts that have to be downloaded', () => {
    expect(webFonts(theme)).toEqual(['Outfit'])
  })
})

describe('themeLabel', () => {
  it('turns the name into a label', () => {
    expect(themeLabel('darkmatter')).toBe('Darkmatter')
    expect(themeLabel('ocean-breeze')).toBe('Ocean Breeze')
  })
})

describe('tweakcnThemeSchema', () => {
  it('makes a name like "Light Green" usable as a file name', () => {
    expect(tweakcnThemeSchema.parse({ ...theme, name: 'Light Green' }).name).toBe('light-green')
  })

  it('refuses a name without letters or digits', () => {
    expect(tweakcnThemeSchema.safeParse({ ...theme, name: '!!!' }).success).toBe(false)
  })
})
