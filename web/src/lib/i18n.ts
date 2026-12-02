import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { z } from 'zod'
import { languages, type Language } from '@bardash/shared'
import en from '@/locales/en.json'
import nl from '@/locales/nl.json'
import { read, store } from './storage'

// Every language needs all the texts of en.json: forget one in nl.json, and TypeScript gives an error
const resources: Record<Language, { translation: typeof en }> = {
  en: { translation: en },
  nl: { translation: nl },
}

// Your language is saved with your user. We also remember it in this browser, for the login page:
// there we don't know yet who you are
const LANGUAGE_KEY = 'bardash:language'

// <html lang="nl">: so screen readers pronounce it right, and the browser does not offer to translate the page
i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language
})

void i18n.use(initReactI18next).init({
  resources,
  lng: languages.find((language) => language === read(LANGUAGE_KEY)) ?? browserLanguage(),
  fallbackLng: 'en',
  // React already makes sure that a name like "<b>" is shown as text
  interpolation: { escapeValue: false },
})

// The first language of the browser that we have, e.g. nl for "nl-BE"
function browserLanguage(): Language {
  for (const preferred of navigator.languages) {
    const language = languages.find((language) => preferred.startsWith(language))

    if (language) return language
  }

  return 'en'
}

// null: this user has not chosen a language yet
export async function applyLanguage(chosen: Language | null) {
  const language = chosen ?? browserLanguage()
  store(LANGUAGE_KEY, language)

  if (language !== i18n.language) await i18n.changeLanguage(language)
}

// The error texts of every form. The schemas in shared/ only say what is allowed, e.g. .min(12)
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
