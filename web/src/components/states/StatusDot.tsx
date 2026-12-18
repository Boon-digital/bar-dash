import { cn } from '@/lib/utils'

interface Props {
  ok: boolean
  className?: string
}

// aria-hidden: the text next to it says the same
export function StatusDot({ ok, className }: Props) {
  return (
    <span aria-hidden className={cn('size-2 shrink-0 rounded-full', ok ? 'bg-success' : 'bg-destructive', className)} />
  )
}
