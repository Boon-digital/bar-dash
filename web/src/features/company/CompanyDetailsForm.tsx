import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, type Control } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { companySchema, type Company } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import { DialogClose, DialogFooter } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { errorMessage } from '@/lib/api'
import { useUpdateCompany } from './api'
import { TimezoneSelect } from './TimezoneSelect'

// The form in the dialog of the details
export function CompanyDetailsForm({ company, onSaved }: { company: Company; onSaved: () => void }) {
  const { t } = useTranslation()
  const updateCompany = useUpdateCompany()
  // The same schema as the API uses, so the form shows the same errors before anything is sent
  const form = useForm({ resolver: zodResolver(companySchema), defaultValues: company })
  const { isSubmitting, errors } = form.formState

  async function save(values: Company) {
    try {
      await updateCompany.mutateAsync(values)
      toast.success(t('company.details.saved'))
      onSaved()
    } catch (error) {
      form.setError('root', { message: errorMessage(error) })
    }
  }

  return (
    // noValidate: let our own checks show the errors, not the browser's popups
    <form noValidate onSubmit={form.handleSubmit(save)} className="flex flex-col gap-6">
      <FieldGroup>
        {/* Next to each other, and below each other on a phone */}
        <div className="grid gap-5 sm:grid-cols-2">
          <DetailsField
            control={form.control}
            name="name"
            label={t('company.details.name')}
            description={t('company.details.nameDescription')}
          />
          <DetailsField control={form.control} name="legalName" label={t('company.details.legalName')} />
        </div>

        <DetailsField control={form.control} name="address" label={t('company.details.address')} />

        <Controller
          name="timezone"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="company-timezone">{t('company.details.timezone')}</FieldLabel>
              <TimezoneSelect
                id="company-timezone"
                value={field.value}
                onChange={field.onChange}
                invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        {errors.root && <FieldError>{errors.root.message}</FieldError>}
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{t('common.cancel')}</DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {t('common.save')}
        </Button>
      </DialogFooter>
    </form>
  )
}

interface DetailsFieldProps {
  control: Control<Company>
  name: 'name' | 'legalName' | 'address'
  label: string
  description?: string
}

// One text field with its label above it
function DetailsField({ control, name, label, description }: DetailsFieldProps) {
  const id = `company-${name}`

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <Input {...field} id={id} autoComplete="off" aria-invalid={fieldState.invalid} />
          {description && <FieldDescription>{description}</FieldDescription>}
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  )
}
