import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { inviteUserSchema, type InviteUser, type User } from '@bardash/shared'
import { SelectField, TextField } from '@/components/form/fields'
import { RecordForm } from '@/components/form/RecordForm'
import { ApiError, errorMessage } from '@/lib/api'
import { useRoleOptions } from './use-role-options'

interface Props {
  user: User
  currentUser: User
  // Throws an ApiError when saving fails; the form shows it
  onSubmit: (values: InviteUser) => Promise<void>
  onCancel: () => void
  onDirtyChange: (dirty: boolean) => void
}

// The edit mode of UserPanel. The same fields and the same checks as when you invite someone
export function UserForm({ user, currentUser, onSubmit, ...props }: Props) {
  const { t } = useTranslation()
  const roleOptions = useRoleOptions(currentUser)
  // You can change your own name and email, but not your own role
  const isYou = user.id === currentUser.id
  const form = useForm({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: { name: user.name, email: user.email, role: user.role },
  })

  async function submit(values: InviteUser) {
    try {
      await onSubmit(values)
    } catch (error) {
      // 409 = someone else already has this email. Anything else shows next to the buttons
      if (!(error instanceof ApiError) || error.status !== 409) throw error

      form.setError('email', { message: errorMessage(error) })
    }
  }

  return (
    <RecordForm form={form} onSubmit={submit} {...props}>
      <div className="divide-y">
        <TextField control={form.control} name="name" label={t('users.name')} autoFocus />
        <TextField control={form.control} name="email" label={t('users.email')} type="email" />
        <SelectField
          control={form.control}
          name="role"
          label={t('users.role')}
          options={roleOptions}
          disabled={isYou}
          description={isYou ? t('users.panel.ownRole') : undefined}
        />
      </div>
    </RecordForm>
  )
}
