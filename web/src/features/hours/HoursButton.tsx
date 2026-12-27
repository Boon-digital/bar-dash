import type { ComponentProps } from 'react'
import { Ban } from 'lucide-react'
import type { Hours } from '@bardash/shared'
import { cn } from '@/lib/utils'
import { BLOCK_HEIGHT, blockLook, hatched } from './block-styles'
import type { HoursKind } from './hours'
import { useHoursText } from './hours-text'

const openColors =
  'border-emerald-700 bg-emerald-100 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-950 dark:text-emerald-200'

interface Props extends ComponentProps<'button'> {
  kind: HoursKind
  label: string
  // null = closed
  hours: Hours | null
}

export function HoursButton({ kind, label, hours, ...props }: Props) {
  const text = useHoursText(kind)(hours)

  return (
    <button
      type="button"
      aria-label={`${label} ${text}`}
      className={cn(
        blockLook,
        'w-full min-w-0 items-center gap-2 border transition-shadow outline-none',
        'hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50',
        hours ? cn('font-semibold tabular-nums', openColors) : cn('border-transparent font-medium', hatched),
      )}
      style={{ height: BLOCK_HEIGHT }}
      {...props}
    >
      {!hours && <Ban aria-hidden className="hidden size-3.5 shrink-0 @min-[7rem]:block" />}
      <span className="truncate">{text}</span>
    </button>
  )
}
