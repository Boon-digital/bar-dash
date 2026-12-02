import { CircleAlert, Copy } from 'lucide-react'
import { toast } from 'sonner'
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

const dateTimeFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

interface Props {
  user: User | null
  link?: PasswordLink
  error: Error | null
  onClose: () => void
}

// Shows a new one-time link. The app cannot send email yet, so the admin sends it on themselves
export function PasswordLinkDialog({ user, link, error, onClose }: Props) {
  function copy(url: string) {
    navigator.clipboard.writeText(url).then(
      () => toast.success('Link copied'),
      () => toast.error('Copying did not work. Select the link and copy it yourself.'),
    )
  }

  return (
    <Dialog open={user !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Password link for {user?.name}</DialogTitle>
          <DialogDescription>
            Send this link to {user?.name} yourself, for example by email. Anyone with the link can choose the password,
            so only send it to them.
            {user?.hasPassword && ' Their current password keeps working until they choose a new one.'}
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Could not create a link</AlertTitle>
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        ) : link ? (
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <Input value={link.url} readOnly aria-label="Password link" onFocus={(e) => e.target.select()} />
              <Button type="button" variant="outline" onClick={() => copy(link.url)}>
                <Copy />
                Copy
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Works once, until {dateTimeFormat.format(new Date(link.expiresAt))}.
            </p>
          </div>
        ) : (
          <Skeleton className="h-9 w-full" aria-label="Creating the link" />
        )}

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
