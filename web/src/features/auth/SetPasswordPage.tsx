import { useQuery } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert } from 'lucide-react'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { passwordSchema, type PasswordLinkOwner, type User } from '@bardash/shared'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { errorMessage } from '@/lib/api'
import { i18n } from '@/lib/i18n'
import { checkPasswordLink, setPassword } from './api'
import { AuthCard } from './AuthCard'

// Typing it twice catches a typo you would otherwise only notice at your next login
const formSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((values) => values.password === values.confirm, {
    // A function, so the text is in the language you have at that moment
    error: () => i18n.t('validation.passwordsDoNotMatch'),
    path: ['confirm'],
  })

export function SetPasswordPage({ token, onDone }: { token: string; onDone: (user: User) => void }) {
  const { t } = useTranslation()
  const owner = useQuery({
    queryKey: ['password-link', token],
    queryFn: () => checkPasswordLink(token),
    enabled: token !== '',
    retry: false,
  })

  return (
    <AuthCard title={t('setPassword.title')} description={t('setPassword.description')}>
      {!token || owner.isError ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t('setPassword.linkFailedTitle')}</AlertTitle>
          <AlertDescription>{t('setPassword.linkFailedDescription')}</AlertDescription>
        </Alert>
      ) : owner.isPending ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label={t('setPassword.checking')}>
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      ) : (
        <SetPasswordForm token={token} owner={owner.data} onDone={onDone} />
      )}
    </AuthCard>
  )
}

function SetPasswordForm({
  token,
  owner,
  onDone,
}: {
  token: string
  owner: PasswordLinkOwner
  onDone: (user: User) => void
}) {
  const { t } = useTranslation()
  const form = useForm({ resolver: zodResolver(formSchema), defaultValues: { password: '', confirm: '' } })

  async function onSubmit({ password }: z.infer<typeof formSchema>) {
    try {
      onDone(await setPassword({ token, password }))
    } catch (error) {
      form.setError('root', { message: errorMessage(error) })
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        {/* Shown so you know which account this is, and so password managers save it with the right email */}
        <Field>
          <FieldLabel htmlFor="set-password-email">{t('setPassword.email')}</FieldLabel>
          <Input id="set-password-email" type="email" autoComplete="username" value={owner.email} readOnly />
        </Field>
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="set-password-new">{t('setPassword.newPassword')}</FieldLabel>
              <Input
                {...field}
                id="set-password-new"
                type="password"
                autoComplete="new-password"
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription>{t('setPassword.hint')}</FieldDescription>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="confirm"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="set-password-confirm">{t('setPassword.repeatPassword')}</FieldLabel>
              <Input
                {...field}
                id="set-password-confirm"
                type="password"
                autoComplete="new-password"
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        {form.formState.errors.root && <FieldError>{form.formState.errors.root.message}</FieldError>}
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('setPassword.submit')}
        </Button>
      </FieldGroup>
    </form>
  )
}
