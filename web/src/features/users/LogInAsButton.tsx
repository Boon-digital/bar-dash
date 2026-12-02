import { Eye } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import type { User } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/api'
import { startImpersonating } from '@/lib/auth'

// The eye at the end of a row: log in as this user, to see the app like they do
export function LogInAsButton({ user }: { user: User }) {
  const { t } = useTranslation()
  const label = t('impersonation.logInAs', { name: user.name })

  async function logInAs() {
    try {
      await startImpersonating(user.id)
    } catch (error) {
      toast.error(errorMessage(error))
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
