import type { ComponentProps } from 'react'
import { Ban, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { shiftBackgrounds, shiftColors } from '@/features/positions/colors'
import { cn } from '@/lib/utils'
import type { ShiftLook } from './roster'
import { timesText } from './roster-text'
import { FADE_WIDTH, hatched, NAME_WIDTH } from './styles'

interface Props extends ComponentProps<'button'> {
  look: ShiftLook
  isSick?: boolean
  // Why this shift may be a mistake. Shows a sign, and the text when you point at it
  warning?: string
  // faded: where the shift was while you drag it. preview: where it goes
  dragState?: 'faded' | 'preview'
}

function colorsOf({ position, status }: ShiftLook) {
  const color = position?.color

  return cn(
    color ? shiftColors[color] : 'border-foreground/40',
    status === 'draft' ? 'border-dashed bg-background' : color && shiftBackgrounds[color],
  )
}

// One shift. The color is the position, and a dashed line means that the staff can't see it yet.
// Without an onClick it is not a button, because then you can only look
export function ShiftBlock({ look, isSick = false, warning, dragState, className, children, ...props }: Props) {
  const { t } = useTranslation()
  const classes = cn(
    // clip and not hidden: with hidden, the sticky parts below would not work
    '@container relative flex h-11 w-full min-w-0 flex-col items-start justify-center overflow-clip rounded-md border px-2 text-left text-xs leading-tight',
    isSick ? cn('border-transparent', hatched) : colorsOf(look),
    dragState === 'faded' && 'opacity-40',
    dragState === 'preview' && 'pointer-events-none z-10 shadow-md ring-2 ring-ring',
    className,
  )
  const content = (
    <>
      {/* sticky: when a part of the shift is off the screen, you can still read it */}
      <span className="sticky max-w-full" style={{ left: NAME_WIDTH + FADE_WIDTH }}>
        <span className="block truncate font-semibold tabular-nums">{isSick ? t('roster.sick') : timesText(look)}</span>
        <span className={cn('block truncate', warning && 'pr-4')}>
          {isSick ? timesText(look) : look.position?.name}
        </span>
      </span>
      {(isSick || warning) && (
        // Next to the position and not next to the times: those always have to fit. Only "Sick" is on the first line
        <span
          aria-hidden
          className={cn('pointer-events-none absolute inset-x-1.5 flex justify-end', isSick ? 'top-1.5' : 'bottom-1.5')}
        >
          {/* Only in a wide shift. In a small one it would slide over the text */}
          <span className="@min-[10rem]:sticky" style={{ right: FADE_WIDTH }}>
            {isSick ? <Ban className="size-3.5" /> : <TriangleAlert className="size-3.5 text-destructive" />}
          </span>
        </span>
      )}
      {children}
    </>
  )

  if (!props.onClick) {
    return (
      <div className={classes} style={props.style}>
        {content}
      </div>
    )
  }

  return (
    <button
      type="button"
      title={warning}
      className={cn(
        classes,
        'transition-shadow outline-none hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50',
      )}
      {...props}
    >
      {content}
    </button>
  )
}
