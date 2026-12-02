import type en from './locales/en.json'

// Now t('...') only accepts texts that exist in en.json: a typo is an error, and your editor completes the names
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: typeof en }
  }
}
