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

const timezones = Intl.supportedValuesOf('timeZone')

interface Props {
  id: string
  value: string
  onChange: (timezone: string | null) => void
  invalid: boolean
}

export function TimezoneSelect({ id, value, onChange, invalid }: Props) {
  const { t } = useTranslation()

  return (
    // autoHighlight: Enter picks the first match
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
