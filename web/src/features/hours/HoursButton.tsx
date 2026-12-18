import type { ComponentProps } from 'react'
import { Clock } from 'lucide-react'
import type { Hours } from '@bardash/shared'
import { StatusDot } from '@/components/states/StatusDot'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { isWholeDay, type HoursKind } from './hours'
import { useHoursText } from './hours-text'

// Half of muted: in some themes muted is the same as accent
const openColors =
  'bg-accent text-accent-foreground hover:bg-accent/70 aria-expanded:bg-accent/70 dark:hover:bg-accent/70'
const closedColors = 'bg-muted/50 font-normal text-muted-foreground hover:bg-muted dark:hover:bg-muted'

interface Props extends ComponentProps<typeof Button> {
  kind: HoursKind
  label: string
  // null = closed
  hours: Hours | null
}

export function HoursButton({ kind, label, hours, ...props }: Props) {
  const text = useHoursText(kind)(hours)

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn('px-2 tabular-nums', hours ? openColors : closedColors)}
      aria-label={`${label} ${text}`}
      {...props}
    >
      <HoursIcon kind={kind} hours={hours} />
      {text}
    </Button>
  )
}

// data-slot: WeekSection hides it when there is little room
function HoursIcon({ kind, hours }: Pick<Props, 'kind' | 'hours'>) {
  return (
    <span data-slot="hours-icon" className="flex size-3.5 items-center justify-center">
      {hours && !isWholeDay(kind, hours) ? <Clock className="text-success" /> : <StatusDot ok={hours !== null} />}
    </span>
  )
}
