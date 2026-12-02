import { CircleAlert, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import type { PasswordLink, User } from '@bardash/shared'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { errorMessage } from '@/lib/api'
import { formatDateTime } from '@/lib/format'

interface Props {
  user: User | null
  link?: PasswordLink
  error: Error | null
  onClose: () => void
}

// Shows a new one-time link. The app cannot send email yet, so the admin sends it on themselves
export function PasswordLinkDialog({ user, link, error, onClose }: Props) {
  const { t } = useTranslation()
  const name = user?.name

  function copy(url: string) {
    navigator.clipboard.writeText(url).then(
      () => toast.success(t('users.passwordLink.copied')),
      () => toast.error(t('copy.failed')),
    )
  }

  return (
    <Dialog open={user !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('users.passwordLink.title', { name })}</DialogTitle>
          <DialogDescription>
            {t('users.passwordLink.description', { name })}
            {user?.hasPassword && ` ${t('users.passwordLink.currentKeepsWorking')}`}
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>{t('users.passwordLink.createFailed')}</AlertTitle>
            <AlertDescription>{errorMessage(error)}</AlertDescription>
          </Alert>
        ) : link ? (
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <Input
                value={link.url}
                readOnly
                aria-label={t('users.passwordLink.label')}
                onFocus={(e) => e.target.select()}
              />
              <Button type="button" variant="outline" onClick={() => copy(link.url)}>
                <Copy />
                {t('copy.button')}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              {t('users.passwordLink.validUntil', { date: formatDateTime(link.expiresAt) })}
            </p>
          </div>
        ) : (
          <Skeleton className="h-9 w-full" aria-label={t('users.passwordLink.creating')} />
        )}

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>{t('common.close')}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
