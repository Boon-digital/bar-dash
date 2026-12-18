import type { ComponentProps } from 'react'
import { Clock } from 'lucide-react'
import { StatusDot } from '@/components/states/StatusDot'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { isWholeDay, type Hours, type HoursKind } from './hours'
import { useHoursText } from './hours-text'

// Filled in stands out, closed is softer. Half of the muted color, because in some themes it is the same as the accent color
const openColors =
  'bg-accent text-accent-foreground hover:bg-accent/70 aria-expanded:bg-accent/70 dark:hover:bg-accent/70'
const closedColors = 'bg-muted/50 font-normal text-muted-foreground hover:bg-muted dark:hover:bg-muted'

interface Props extends ComponentProps<typeof Button> {
  kind: HoursKind
  // Whose hours and which day, e.g. "Lisa, Friday". You see that next to the button, but a screen reader only reads the button
  label: string
  // null = closed
  hours: Hours | null
}

// Shows the hours of a day of the normal week, and opens the dialog to change them
export function HoursButton({ kind, label, hours, ...props }: Props) {
  const text = useHoursText(kind)(hours)

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn('px-2 tabular-nums', hours ? openColors : closedColors)}
      aria-label={`${label} ${text}`}
      // What the dialog adds to its button, e.g. onClick
      {...props}
    >
      <HoursIcon kind={kind} hours={hours} />
      {text}
    </Button>
  )
}

// The same for a person and for the bar: a green clock for some hours, a green dot for a whole day (only a person
// has that), and a red dot when they can't work or the bar is closed. Always as wide as the clock, so the text after
// it starts in the same place. data-slot: WeekSection hides it when there is little room
function HoursIcon({ kind, hours }: Pick<Props, 'kind' | 'hours'>) {
  return (
    <span data-slot="hours-icon" className="flex size-3.5 items-center justify-center">
      {hours && !isWholeDay(kind, hours) ? <Clock className="text-success" /> : <StatusDot ok={hours !== null} />}
    </span>
  )
}
