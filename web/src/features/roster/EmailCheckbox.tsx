import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { EmailResult } from '@bardash/shared'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldLabel } from '@/components/ui/field'
import { formatList } from '@/lib/format'

interface Props {
  id: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function EmailCheckbox({ id, label, checked, onChange }: Props) {
  return (
    <Field orientation="horizontal">
      <Checkbox id={id} checked={checked} onCheckedChange={onChange} />
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
    </Field>
  )
}

export function useWarnNotSent() {
  const { t } = useTranslation()

  return ({ notSentTo }: EmailResult) => {
    if (notSentTo.length > 0) toast.warning(t('roster.email.failed', { names: formatList(notSentTo) }))
  }
}
