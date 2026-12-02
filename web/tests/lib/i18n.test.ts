import { describe, expect, it, vi } from 'vitest'
import { inviteUserSchema, passwordSchema } from '@bardash/shared'
import { ApiError, errorMessage } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { applyLanguage, i18n } from '@/lib/i18n'
import en from '@/locales/en.json'
import nl from '@/locales/nl.json'

// { users: { name: 'Name' } } → { 'users.name': 'Name' }
function flatten(texts: object, prefix = ''): Record<string, string> {
  return Object.fromEntries(
    Object.entries(texts).flatMap(([key, value]) =>
      typeof value === 'string' ? [[prefix + key, value]] : Object.entries(flatten(value, `${prefix}${key}.`)),
    ),
  )
}

const placeholders = (text: string) => (text.match(/{{\w+}}/g) ?? []).sort()

describe('the texts', () => {
  // TypeScript already finds a text that is missing in nl.json, but not one too many or a typo in {{name}}
  it('are the same in every language, with the same {{placeholders}}', () => {
    const english = flatten(en)
    const dutch = flatten(nl)

    expect(Object.keys(dutch).sort()).toEqual(Object.keys(english).sort())

    for (const [key, text] of Object.entries(english)) {
      expect(placeholders(dutch[key]!), key).toEqual(placeholders(text))
    }
  })
})

describe('applyLanguage', () => {
  it('switches the app, and remembers it for the login page', async () => {
    await applyLanguage('nl')

    expect(i18n.t('menu.roster')).toBe('Rooster')
    expect(document.documentElement).toHaveAttribute('lang', 'nl')
    expect(localStorage.getItem('bardash:language')).toBe('nl')
  })

  it('follows the browser when the user has not chosen a language', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr-FR', 'nl-BE', 'en-US'])
    await applyLanguage(null)

    expect(i18n.language).toBe('nl')
  })

  it('uses English when we do not have the language of the browser', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr-FR'])
    await applyLanguage(null)

    expect(i18n.language).toBe('en')
  })
})

describe('texts that do not come from a screen', () => {
  it('translates the errors of a form', async () => {
    const messages = () => [
      ...(inviteUserSchema.safeParse({ email: 'nope', name: '', role: 'user' }).error?.issues ?? []),
      ...(passwordSchema.safeParse('short').error?.issues ?? []),
    ]
    expect(messages().map((issue) => issue.message)).toEqual([
      'Enter a valid email address',
      'Fill in this field',
      'Use at least 12 characters',
    ])

    await applyLanguage('nl')
    expect(messages().map((issue) => issue.message)).toEqual([
      'Vul een geldig e-mailadres in',
      'Vul dit veld in',
      'Gebruik minstens 12 tekens',
    ])
  })

  it('translates an error from the API by its code', async () => {
    const error = new ApiError(409, 'EMAIL_IN_USE', 'For developers')
    expect(errorMessage(error)).toBe('A user with this email already exists')

    await applyLanguage('nl')
    expect(errorMessage(error)).toBe('Er is al een gebruiker met dit e-mailadres')
    expect(errorMessage(new Error('Some bug'))).toBe('Er ging iets mis. Probeer het opnieuw')
  })

  it('writes dates like people do in that language', async () => {
    expect(formatDate('2026-05-15T09:00:00.000Z')).toBe('15 May 2026')

    await applyLanguage('nl')
    expect(formatDate('2026-05-15T09:00:00.000Z')).toBe('15 mei 2026')
  })
})
