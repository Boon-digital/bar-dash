import { Eye } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import type { User } from '@bardash/shared'
import { IconButton } from '@/components/form/IconButton'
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
    <IconButton label={label} onClick={() => void logInAs()}>
      <Eye />
    </IconButton>
  )
}
