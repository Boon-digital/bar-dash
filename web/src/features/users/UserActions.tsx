import { useState, type ReactNode } from 'react'
import { KeyRound, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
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
import { errorMessage } from '@/lib/api'
import { useCreatePasswordLink, useDeleteUser } from './api'
import { PasswordLinkDialog } from './PasswordLinkDialog'

interface Props {
  user: User
  currentUser: User
  onRemoved: () => void
}

// What you can do with a user, at the bottom of their panel
export function UserActions({ user, currentUser, onRemoved }: Props) {
  const { t } = useTranslation()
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
      toast.success(t('users.remove.done', { name: user.name }))
      onRemoved()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <section aria-label={t('common.actions')} className="flex flex-col gap-1">
      <h3 className="text-sm font-medium">{t('common.actions')}</h3>
      <div className="divide-y">
        <ActionRow title={t('users.passwordLink.label')} description={t('users.passwordLink.explanation')}>
          <Button variant="outline" size="sm" onClick={openPasswordLink}>
            <KeyRound />
            {t('users.passwordLink.create')}
          </Button>
        </ActionRow>

        {/* You cannot remove yourself, so nobody locks themselves out by accident */}
        {user.id !== currentUser.id && (
          <ActionRow title={t('users.remove.label')} description={t('users.remove.explanation')}>
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
                <UserX />
                {t('users.remove.button')}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('users.remove.title', { name: user.name })}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('users.remove.description', { email: user.email })}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" onClick={() => void remove()}>
                    {t('users.remove.confirm')}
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
