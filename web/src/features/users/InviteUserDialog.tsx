import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { inviteUserSchema, type InviteUser } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ApiError, errorMessage } from '@/lib/api'
import { useInviteUser } from './api'
import { useRoleOptions } from './use-role-options'

const emptyForm: InviteUser = { email: '', name: '', role: 'user' }

export function InviteUserDialog() {
  const { t } = useTranslation()
  const roleOptions = useRoleOptions()
  const [open, setOpen] = useState(false)
  const inviteUser = useInviteUser()
  // The same schema as the API uses, so the form shows the same errors before anything is sent
  const form = useForm({ resolver: zodResolver(inviteUserSchema), defaultValues: emptyForm })

  function handleOpenChange(next: boolean) {
    setOpen(next)

    if (!next) form.reset()
  }

  async function onSubmit(values: InviteUser) {
    try {
      const user = await inviteUser.mutateAsync(values)
      toast.success(t('users.invite.done', { name: user.name }))
      handleOpenChange(false)
    } catch (error) {
      // 409 = this email is already on the list: show that at the email
      const field = error instanceof ApiError && error.status === 409 ? 'email' : 'root'
      form.setError(field, { message: errorMessage(error) })
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button />}>
        <UserPlus />
        {t('users.invite.button')}
      </DialogTrigger>
      <DialogContent>
        {/* noValidate: let our own checks show the errors, not the browser's popups */}
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>{t('users.invite.title')}</DialogTitle>
            <DialogDescription>{t('users.invite.description')}</DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="invite-email">{t('users.email')}</FieldLabel>
                  <Input
                    {...field}
                    id="invite-email"
                    type="email"
                    autoComplete="off"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="invite-name">{t('users.name')}</FieldLabel>
                  <Input {...field} id="invite-name" autoComplete="off" aria-invalid={fieldState.invalid} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              name="role"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="invite-role">{t('users.role')}</FieldLabel>
                  {/* items: so the closed select shows "User", not the raw value "user" */}
                  <Select name={field.name} items={roleOptions} value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="invite-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roleOptions.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldDescription>{t('users.invite.roleDescription')}</FieldDescription>
                </Field>
              )}
            />
            {form.formState.errors.root && <FieldError>{form.formState.errors.root.message}</FieldError>}
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>{t('common.cancel')}</DialogClose>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {t('users.invite.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
