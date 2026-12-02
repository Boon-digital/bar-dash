import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { UserPlus } from 'lucide-react'
import { toast } from 'sonner'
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
import { ApiError } from '@/lib/api'
import { useInviteUser } from './api'

const emptyForm: InviteUser = { email: '', name: '', role: 'user' }

const roleItems = [
  { value: 'user', label: 'User' },
  { value: 'admin', label: 'Admin' },
]

export function InviteUserDialog() {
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
      toast.success(`${user.name} can now log in`)
      handleOpenChange(false)
    } catch (error) {
      // CONFLICT = this email is already on the list
      if (error instanceof ApiError && error.code === 'CONFLICT') {
        form.setError('email', { message: error.message })
      } else {
        form.setError('root', { message: error instanceof Error ? error.message : 'Something went wrong' })
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button />}>
        <UserPlus />
        Invite user
      </DialogTrigger>
      <DialogContent>
        {/* noValidate: let our own checks show the errors, not the browser's popups */}
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>Invite user</DialogTitle>
            <DialogDescription>
              They can log in with Google or Microsoft, using exactly this email address.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="invite-email">Email</FieldLabel>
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
                  <FieldLabel htmlFor="invite-name">Name</FieldLabel>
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
                  <FieldLabel htmlFor="invite-role">Role</FieldLabel>
                  {/* items: so the closed select shows "User", not the raw value "user" */}
                  <Select name={field.name} items={roleItems} value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="invite-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roleItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldDescription>Admins can do everything. Users can only see the roster.</FieldDescription>
                </Field>
              )}
            />
            {form.formState.errors.root && <FieldError>{form.formState.errors.root.message}</FieldError>}
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              Invite
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
