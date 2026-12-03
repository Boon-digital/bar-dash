import { Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from '@/components/ui/combobox'

// Every timezone the browser knows, e.g. "Europe/Amsterdam". More than 400, so you can search in the list
const timezones = Intl.supportedValuesOf('timeZone')

interface Props {
  id: string
  value: string
  onChange: (timezone: string | null) => void
  invalid: boolean
}

// Looks like a normal select, with a search field inside the list. So you always see which one is chosen
export function TimezoneSelect({ id, value, onChange, invalid }: Props) {
  const { t } = useTranslation()

  return (
    // autoHighlight: Enter picks the first one that fits
    <Combobox items={timezones} value={value} onValueChange={onChange} autoHighlight>
      <ComboboxTrigger
        id={id}
        aria-invalid={invalid}
        render={<Button variant="outline" className="cursor-pointer font-normal" />}
      >
        <Globe className="text-muted-foreground" />
        <span className="flex-1 truncate text-left">
          <ComboboxValue />
        </span>
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxInput
          showTrigger={false}
          placeholder={t('company.details.timezoneSearch')}
          aria-label={t('company.details.timezoneSearch')}
        />
        <ComboboxEmpty>{t('company.details.timezoneNotFound')}</ComboboxEmpty>
        <ComboboxList>
          {(timezone: string) => (
            <ComboboxItem key={timezone} value={timezone}>
              {timezone}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
