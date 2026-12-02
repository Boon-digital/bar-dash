import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { passwordLoginSchema, type PasswordLogin, type User } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { errorMessage } from '@/lib/api'
import { loginWithPassword } from './api'

export function PasswordLoginForm({ onLoggedIn }: { onLoggedIn: (user: User) => void }) {
  const { t } = useTranslation()
  const form = useForm({ resolver: zodResolver(passwordLoginSchema), defaultValues: { email: '', password: '' } })

  async function onSubmit(values: PasswordLogin) {
    try {
      onLoggedIn(await loginWithPassword(values))
    } catch (error) {
      form.setError('root', { message: errorMessage(error) })
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="login-email">{t('login.email')}</FieldLabel>
              <Input
                {...field}
                id="login-email"
                type="email"
                autoComplete="username"
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="login-password">{t('login.password')}</FieldLabel>
              <Input
                {...field}
                id="login-password"
                type="password"
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        {form.formState.errors.root && <FieldError>{form.formState.errors.root.message}</FieldError>}
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('login.submit')}
        </Button>
      </FieldGroup>
    </form>
  )
}
