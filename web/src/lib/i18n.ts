import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { z } from 'zod'
import { languages, type Language } from '@bardash/shared'
import en from '@/locales/en.json'
import nl from '@/locales/nl.json'
import { read, store } from './storage'

// nl.json needs every text of en.json: TypeScript checks it
const resources: Record<Language, { translation: typeof en }> = {
  en: { translation: en },
  nl: { translation: nl },
}

// Also in this browser, for the login page
const LANGUAGE_KEY = 'bardash:language'

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language
})

void i18n.use(initReactI18next).init({
  resources,
  lng: languages.find((language) => language === read(LANGUAGE_KEY)) ?? browserLanguage(),
  fallbackLng: 'en',
  // React already escapes
  interpolation: { escapeValue: false },
})

// e.g. nl for "nl-BE"
function browserLanguage(): Language {
  for (const preferred of navigator.languages) {
    const language = languages.find((language) => preferred.startsWith(language))

    if (language) return language
  }

  return 'en'
}

// null: no language chosen yet
export async function applyLanguage(chosen: Language | null) {
  const language = chosen ?? browserLanguage()
  store(LANGUAGE_KEY, language)

  if (language !== i18n.language) await i18n.changeLanguage(language)
}

z.config({
  customError: (issue) => {
    if (issue.code === 'too_small' && issue.origin === 'string') {
      return issue.minimum === 1
        ? i18n.t('validation.required')
        : i18n.t('validation.minLength', { min: Number(issue.minimum) })
    }

    if (issue.code === 'too_big' && issue.origin === 'string') {
      return i18n.t('validation.maxLength', { max: Number(issue.maximum) })
    }

    if (issue.code === 'invalid_format' && issue.format === 'email') return i18n.t('validation.email')

    return i18n.t('validation.invalid')
  },
})

export { i18n }
