import type { ComponentProps } from 'react'
import { Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Hours, HoursKind } from './hours'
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

// Shows the hours, and opens the dialog to change them. Every place with hours uses it, so they all look the same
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
      {hours && <Clock />}
      {text}
    </Button>
  )
}
