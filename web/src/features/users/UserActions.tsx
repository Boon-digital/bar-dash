import { useState, type ReactNode } from 'react'
import { KeyRound, UserX } from 'lucide-react'
import { toast } from 'sonner'
import type { User } from '@bardash/shared'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useCreatePasswordLink, useDeleteUser } from './api'
import { PasswordLinkDialog } from './PasswordLinkDialog'

interface Props {
  user: User
  currentUser: User
  onRemoved: () => void
}

// What you can do with a user, at the bottom of their panel
export function UserActions({ user, currentUser, onRemoved }: Props) {
  const deleteUser = useDeleteUser()
  const createPasswordLink = useCreatePasswordLink()
  const [showLink, setShowLink] = useState(false)

  // Created on click, not when the dialog opens: then there is exactly one link per click
  function openPasswordLink() {
    setShowLink(true)
    createPasswordLink.mutate(user.id)
  }

  function closePasswordLink() {
    setShowLink(false)
    createPasswordLink.reset()
  }

  async function remove() {
    try {
      await deleteUser.mutateAsync(user.id)
      toast.success(`${user.name} can no longer log in`)
      onRemoved()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong')
    }
  }

  return (
    <section aria-label="Actions" className="flex flex-col gap-1">
      <h3 className="text-sm font-medium">Actions</h3>
      <div className="divide-y">
        <ActionRow title="Password link" description="A link to choose a new password. You send it yourself.">
          <Button variant="outline" size="sm" onClick={openPasswordLink}>
            <KeyRound />
            Create link
          </Button>
        </ActionRow>

        {/* You cannot remove yourself, so nobody locks themselves out by accident */}
        {user.id !== currentUser.id && (
          <ActionRow title="Remove access" description="They can no longer log in. You can invite them again later.">
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
                <UserX />
                Remove
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove {user.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {user.email} can no longer log in. You can invite them again later.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={() => void remove()}>
                    Remove access
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </ActionRow>
        )}
      </div>

      <PasswordLinkDialog
        user={showLink ? user : null}
        link={createPasswordLink.data}
        error={createPasswordLink.error}
        onClose={closePasswordLink}
      />
    </section>
  )
}

// What the button does on the left, the button itself on the right
function ActionRow({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p>{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  )
}
