import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Pencil, SearchX, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import type { InviteUser, User } from '@bardash/shared'
import { DetailField, DetailItem } from '@/components/panel/DetailField'
import { RecordPanel, usePanel } from '@/components/panel/RecordPanel'
import { DetailSkeleton } from '@/components/states/DetailSkeleton'
import { EmptyState } from '@/components/states/EmptyState'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/format'
import { usersQuery, useUpdateUser } from './api'
import { providerLabels } from './labels'
import { RoleBadge } from './RoleBadge'
import { UserActions } from './UserActions'
import { UserForm } from './UserForm'

interface Props {
  id: string
  currentUser: User
  onClose: () => void
}

// The panel on /users/<id>: view a user, edit them, or do something with them (password link, remove)
export function UserPanel({ id, currentUser, onClose }: Props) {
  // The list already has everything about a user, so we look them up in there instead of asking the API again
  const users = useQuery(usersQuery)
  const user = users.data?.find((user) => user.id === id)
  const [editing, setEditing] = useState(false)
  const [dirty, setDirty] = useState(false)
  const panel = usePanel(onClose)
  const updateUser = useUpdateUser()

  if (!user) {
    return (
      <RecordPanel title="User details" panel={panel}>
        {users.isPending ? (
          <DetailSkeleton label="Loading user" />
        ) : (
          <div className="p-4">
            {users.isError ? (
              <ErrorState title="Could not load this user" error={users.error} onRetry={() => void users.refetch()} />
            ) : (
              <EmptyState icon={SearchX} title="User not found" description="Maybe their access was removed." />
            )}
          </div>
        )}
      </RecordPanel>
    )
  }

  const isYou = user.id === currentUser.id

  async function save(values: InviteUser) {
    await updateUser.mutateAsync({ id, ...values })
    toast.success('User saved')
    setEditing(false)
  }

  if (editing) {
    return (
      // The name stays the title, so you see who you are changing
      <RecordPanel icon={UserRound} kind="Editing user" title={user.name} confirmClose={dirty} panel={panel}>
        <UserForm
          user={user}
          isYou={isYou}
          onSubmit={save}
          onCancel={() => setEditing(false)}
          onDirtyChange={setDirty}
        />
      </RecordPanel>
    )
  }

  return (
    <RecordPanel
      icon={UserRound}
      kind="User"
      title={user.name}
      actions={
        <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => setEditing(true)}>
          <Pencil />
          Edit
        </Button>
      }
      panel={panel}
    >
      <div className="flex flex-col gap-8 p-4">
        {/* Name, email and role in the same order as in UserForm, so nothing jumps when you click Edit */}
        <dl className="divide-y">
          <DetailField label="Name" value={user.name} />
          <DetailField label="Email" value={user.email} />
          <DetailItem label="Role">
            <RoleBadge role={user.role} />
          </DetailItem>
          <DetailItem label="Last login with">
            {user.lastProvider ? providerLabels[user.lastProvider] : 'Never logged in'}
          </DetailItem>
          <DetailItem label="Password">{user.hasPassword ? 'Set' : 'Not set'}</DetailItem>
          <DetailItem label="Added">{formatDate(user.createdAt)}</DetailItem>
        </dl>

        <UserActions user={user} currentUser={currentUser} onRemoved={onClose} />
      </div>
    </RecordPanel>
  )
}
