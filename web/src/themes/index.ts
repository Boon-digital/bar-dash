// Kept up to date by npm run theme:add. Labels may be changed by hand
import themeList from './themes.json'

export interface ThemeInfo {
  name: string
  label: string
}

export const themes: ThemeInfo[] = themeList

// Also used in public/theme-init.js
export const defaultTheme = 'claude'
