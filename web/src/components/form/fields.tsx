import { useId, type ComponentProps } from 'react'
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

// The fields of a form in a panel. They work with react-hook-form: pass `control` from useForm and the field `name`.
// Each one is a line like in view mode (DetailItem): the label on the left, the input on the right, and the error
// under the input. Put them in a <div className="divide-y">

const fieldRow =
  'grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-2 *:col-start-2 *:data-[slot=field-label]:col-start-1 *:data-[slot=field-label]:row-start-1'
const labelClass = 'text-xs font-normal text-muted-foreground group-data-[invalid=true]/field:text-destructive'

// T: what the form holds, O: what zod makes of it
interface FieldProps<T extends FieldValues, O> {
  control: Control<T, unknown, O>
  name: FieldPath<T>
  label: string
}

export function TextField<T extends FieldValues, O>({
  control,
  name,
  label,
  ...inputProps
}: FieldProps<T, O> & Pick<ComponentProps<'input'>, 'type' | 'autoFocus'>) {
  const id = useId()

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid} className={fieldRow}>
          <FieldLabel htmlFor={id} className={labelClass}>
            {label}
          </FieldLabel>
          <Input {...field} {...inputProps} id={id} autoComplete="off" aria-invalid={fieldState.invalid} />
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  )
}

// Pick one value from a fixed list, e.g. the role. description: a short explanation under it
export function SelectField<T extends FieldValues, O>({
  control,
  name,
  label,
  options,
  disabled,
  description,
}: FieldProps<T, O> & {
  options: { value: string; label: string }[]
  disabled?: boolean
  description?: string
}) {
  const id = useId()

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid} className={fieldRow}>
          <FieldLabel htmlFor={id} className={labelClass}>
            {label}
          </FieldLabel>
          {/* items: so the closed select shows the label ("Admin"), not the raw value ("admin") */}
          <Select items={options} value={field.value} onValueChange={field.onChange} disabled={disabled}>
            <SelectTrigger id={id} className="w-full" aria-invalid={fieldState.invalid} onBlur={field.onBlur}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {description && <FieldDescription>{description}</FieldDescription>}
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  )
}
