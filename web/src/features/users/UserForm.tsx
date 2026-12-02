import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { inviteUserSchema, type InviteUser, type User } from '@bardash/shared'
import { SelectField, TextField } from '@/components/form/fields'
import { RecordForm } from '@/components/form/RecordForm'
import { ApiError } from '@/lib/api'
import { roleOptions } from './labels'

interface Props {
  user: User
  // You can change your own name and email, but not your own role
  isYou: boolean
  // Throws an ApiError when saving fails; the form shows it
  onSubmit: (values: InviteUser) => Promise<void>
  onCancel: () => void
  onDirtyChange: (dirty: boolean) => void
}

// The edit mode of UserPanel. The same fields and the same checks as when you invite someone
export function UserForm({ user, isYou, onSubmit, ...props }: Props) {
  const form = useForm({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: { name: user.name, email: user.email, role: user.role },
  })

  async function submit(values: InviteUser) {
    try {
      await onSubmit(values)
    } catch (error) {
      // CONFLICT = someone else already has this email. Anything else shows next to the buttons
      if (!(error instanceof ApiError) || error.code !== 'CONFLICT') throw error

      form.setError('email', { message: error.message })
    }
  }

  return (
    <RecordForm form={form} onSubmit={submit} {...props}>
      <div className="divide-y">
        <TextField control={form.control} name="name" label="Name" autoFocus />
        <TextField control={form.control} name="email" label="Email" type="email" />
        <SelectField
          control={form.control}
          name="role"
          label="Role"
          options={roleOptions}
          disabled={isYou}
          description={isYou ? 'You cannot change your own role.' : undefined}
        />
      </div>
    </RecordForm>
  )
}
