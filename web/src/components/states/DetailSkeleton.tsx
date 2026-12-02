import { Skeleton } from '@/components/ui/skeleton'

// For a panel that is loading: a few lines with a name and a value
export function DetailSkeleton({ fields = 6, label = 'Loading' }: { fields?: number; label?: string }) {
  return (
    <div className="flex flex-col divide-y p-4" aria-busy="true" aria-label={label}>
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="flex min-h-12 items-center justify-between">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-4 w-40" />
        </div>
      ))}
    </div>
  )
}
