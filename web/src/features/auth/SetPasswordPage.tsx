import { useQuery } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert } from 'lucide-react'
import { z } from 'zod'
import { passwordSchema, type PasswordLinkOwner, type User } from '@bardash/shared'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { checkPasswordLink, setPassword } from './api'
import { AuthCard } from './AuthCard'

// Typing it twice catches a typo you would otherwise only notice at your next login
const formSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((values) => values.password === values.confirm, { message: 'The passwords do not match', path: ['confirm'] })

export function SetPasswordPage({ token, onDone }: { token: string; onDone: (user: User) => void }) {
  const owner = useQuery({
    queryKey: ['password-link', token],
    queryFn: () => checkPasswordLink(token),
    enabled: token !== '',
    retry: false,
  })

  return (
    <AuthCard title="Choose a password" description="After this you can log in with your email and password">
      {!token || owner.isError ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>This link does not work</AlertTitle>
          <AlertDescription>It has expired or was already used. Ask an admin for a new link.</AlertDescription>
        </Alert>
      ) : owner.isPending ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Checking the link">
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
  const form = useForm({ resolver: zodResolver(formSchema), defaultValues: { password: '', confirm: '' } })

  async function onSubmit({ password }: z.infer<typeof formSchema>) {
    try {
      onDone(await setPassword({ token, password }))
    } catch (error) {
      form.setError('root', { message: error instanceof Error ? error.message : 'Something went wrong' })
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        {/* Shown so you know which account this is, and so password managers save it with the right email */}
        <Field>
          <FieldLabel htmlFor="set-password-email">Email</FieldLabel>
          <Input id="set-password-email" type="email" autoComplete="username" value={owner.email} readOnly />
        </Field>
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="set-password-new">New password</FieldLabel>
              <Input
                {...field}
                id="set-password-new"
                type="password"
                autoComplete="new-password"
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription>At least 12 characters. A short sentence works well.</FieldDescription>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="confirm"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="set-password-confirm">Repeat password</FieldLabel>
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
          Save password and log in
        </Button>
      </FieldGroup>
    </form>
  )
}
