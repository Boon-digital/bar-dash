import { useTranslation } from 'react-i18next'
import { readStoredSidebarOpen } from '@/components/ui/sidebar'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

// Grey blocks in the shape of the app, shown while we check who is logged in.
// The menu is as wide as it will be (open or collapsed), so nothing jumps when the app appears
export function AppShellSkeleton() {
  const { t } = useTranslation()
  const open = readStoredSidebarOpen() ?? true

  return (
    <div className="flex min-h-svh" aria-busy="true" aria-label={t('common.loading')}>
      <div
        className={cn(
          'hidden flex-col gap-3 border-r bg-sidebar md:flex',
          open ? 'w-64 p-4' : 'w-12 items-center px-2 py-4',
        )}
      >
        <Skeleton className={cn('mb-4 h-8', open ? 'w-32' : 'w-8')} />
        <Skeleton className={open ? 'h-6 w-full' : 'size-6'} />
      </div>
      <div className="flex-1 p-4 md:p-6">
        <Skeleton className="mb-6 h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  )
}
