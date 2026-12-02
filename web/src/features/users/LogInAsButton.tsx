import { Eye } from 'lucide-react'
import { toast } from 'sonner'
import type { User } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import { startImpersonating } from '@/lib/auth'

// The eye at the end of a row: log in as this user, to see the app like they do
export function LogInAsButton({ user }: { user: User }) {
  const label = `Log in as ${user.name}`

  async function logInAs() {
    try {
      await startImpersonating(user.id)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong')
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className="cursor-pointer"
      title={label}
      aria-label={label}
      onClick={() => void logInAs()}
    >
      <Eye />
    </Button>
  )
}
