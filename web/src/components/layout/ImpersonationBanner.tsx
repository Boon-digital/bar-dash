import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { stopImpersonating } from '@/lib/auth'

// On top of every page while a developer is logged in as someone else. You cannot close it: what you change is real,
// so you should always see whose name you are using
export function ImpersonationBanner({ name }: { name: string }) {
  const { t } = useTranslation()

  async function stop() {
    try {
      await stopImpersonating()
    } catch {
      toast.error(t('impersonation.stopFailed'))
    }
  }

  return (
    <div
      role="status"
      className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-primary px-4 py-2 text-sm text-primary-foreground md:px-6"
    >
      <span>
        {t('impersonation.loggedInAs')} <strong className="font-semibold">{name}</strong>
      </span>
      <Button variant="secondary" size="sm" onClick={() => void stop()}>
        {t('impersonation.stop')}
      </Button>
    </div>
  )
}
