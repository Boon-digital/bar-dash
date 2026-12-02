import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { languages, type Language } from '@bardash/shared'
import { errorMessage } from '@/lib/api'
import { useUpdateMe } from './api'
import { SectionTitle } from './SectionTitle'

// Each in its own language and not translated, so you can always find yours
const languageNames: Record<Language, string> = { en: 'English', nl: 'Nederlands' }

// Saved with your user, so it is the same on every device. Applies straight away, so there is no save button
export function LanguageSettings() {
  const { t, i18n } = useTranslation()
  const updateMe = useUpdateMe()

  function choose(language: Language) {
    updateMe.mutate({ language }, { onError: (error) => toast.error(errorMessage(error)) })
  }

  return (
    <section className="flex flex-col gap-3">
      <SectionTitle title={t('settings.language.title')} description={t('settings.language.description')} />
      <RadioGroup
        aria-label={t('settings.language.title')}
        value={i18n.language as Language}
        onValueChange={choose}
        className="flex flex-col gap-2"
      >
        {languages.map((language) => (
          <Radio.Root
            key={language}
            value={language}
            // So a screen reader pronounces the name in its own language
            lang={language}
            className="flex h-11 items-center justify-between rounded-lg border px-3 text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-accent"
          >
            {languageNames[language]}
            <Radio.Indicator>
              <Check className="size-4 text-primary" />
            </Radio.Indicator>
          </Radio.Root>
        ))}
      </RadioGroup>
    </section>
  )
}
