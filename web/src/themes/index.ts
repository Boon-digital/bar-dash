// The list is kept up to date by `npm run theme:add`. You may change the labels by hand
import themeList from './themes.json'

export interface ThemeInfo {
  name: string
  label: string
}

export const themes: ThemeInfo[] = themeList

// Used when nothing is stored yet, or when the stored theme no longer exists. Also in public/theme-init.js
export const defaultTheme = 'claude'
