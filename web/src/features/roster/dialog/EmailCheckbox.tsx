import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { EmailResult } from '@bardash/shared'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldLabel } from '@/components/ui/field'
import { formatList } from '@/lib/format'

interface Props {
  id: string
  // E.g. "Email Lisa and Tom"
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

// The box that says if the staff get an email about what you do. The same in the three places that change what
// they see: Publish, the shift dialog and Delete (decisions 176, 178, 85)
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

// After saving: a warning when an email could not be sent. What you did is saved anyway, so you only have to
// tell them another way
export function useWarnNotSent() {
  const { t } = useTranslation()

  return ({ notSentTo }: EmailResult) => {
    if (notSentTo.length > 0) toast.warning(t('roster.email.failed', { names: formatList(notSentTo) }))
  }
}
