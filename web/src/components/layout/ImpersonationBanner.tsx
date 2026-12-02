import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { stopImpersonating } from '@/lib/auth'

// On top of every page while an admin is logged in as someone else. You cannot close it: what you change is real,
// so you should always see whose name you are using
export function ImpersonationBanner({ name }: { name: string }) {
  async function stop() {
    try {
      await stopImpersonating()
    } catch {
      toast.error('Stopping failed. Please try again.')
    }
  }

  return (
    <div
      role="status"
      className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-primary px-4 py-2 text-sm text-primary-foreground md:px-6"
    >
      <span>
        You are logged in as <strong className="font-semibold">{name}</strong>
      </span>
      <Button variant="secondary" size="sm" onClick={() => void stop()}>
        Stop
      </Button>
    </div>
  )
}
