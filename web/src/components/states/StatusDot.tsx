import { cn } from '@/lib/utils'

interface Props {
  // true = green: someone can work, or the bar is open. false = red: they can't, or it is closed
  ok: boolean
  className?: string
}

// A small round dot. Only for the eye: the text next to it says the same, so a screen reader skips it.
// The hours on the Availability and Company pages and the Person list of the shift dialog use it,
// so green and red mean the same everywhere
export function StatusDot({ ok, className }: Props) {
  return (
    <span aria-hidden className={cn('size-2 shrink-0 rounded-full', ok ? 'bg-success' : 'bg-destructive', className)} />
  )
}
