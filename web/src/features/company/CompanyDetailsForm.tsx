import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, type Control } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { companySchema, type Company } from '@bardash/shared'
import { LeavePageGuard } from '@/components/form/LeavePageGuard'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { errorMessage } from '@/lib/api'
import { useUpdateCompany } from './api'
import { TimezoneSelect } from './TimezoneSelect'

export function CompanyDetailsForm({ company }: { company: Company }) {
  const { t } = useTranslation()
  const updateCompany = useUpdateCompany()
  // The same schema as the API uses, so the form shows the same errors before anything is sent
  const form = useForm({ resolver: zodResolver(companySchema), defaultValues: company })
  const { isDirty, isSubmitting, errors } = form.formState

  async function save(values: Company) {
    try {
      const saved = await updateCompany.mutateAsync(values)
      // From now on these are the values to compare with, so there is nothing unsaved any more
      form.reset(saved)
      toast.success(t('company.details.saved'))
    } catch (error) {
      form.setError('root', { message: errorMessage(error) })
    }
  }

  return (
    // noValidate: let our own checks show the errors, not the browser's popups
    <form noValidate onSubmit={form.handleSubmit(save)}>
      <LeavePageGuard dirty={isDirty} />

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

        <div className="grid gap-5 sm:grid-cols-2">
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
        </div>

        <div className="flex items-center justify-end gap-4">
          {errors.root && <FieldError className="mr-auto">{errors.root.message}</FieldError>}
          <Button type="submit" disabled={isSubmitting}>
            {t('company.details.save')}
          </Button>
        </div>
      </FieldGroup>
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
