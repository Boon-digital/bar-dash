import type { ComponentProps, CSSProperties } from 'react'
import { Ban, Plus, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DayHours } from '@/features/hours/hours'
import { shiftBackgrounds, shiftColors } from '@/features/positions/colors'
import { cn } from '@/lib/utils'
import type { ShiftLook } from './roster'
import { timesText, useRosterText } from './roster-text'

// The blocks in a row of the roster: a shift, the time that someone can't work, and the plus to add a shift.
// The Week and the Day view both use them, so they look the same in both

// In pixels. Every block is this high. The Day view stacks shifts with it, and an empty cell in the Week view keeps it
export const BLOCK_HEIGHT = 44

// What a shift and an unavailable block share. @container: the text inside can ask how wide the block is.
// clip and not hidden: with hidden, the sticky parts inside would not work
const blockLook = '@container flex overflow-clip rounded-md px-2 text-left text-xs leading-tight'

// Diagonal lines: someone can't work then. currentColor, so it fits with every theme
const hatched =
  'bg-muted bg-[repeating-linear-gradient(135deg,transparent_0_5px,color-mix(in_oklch,currentColor_12%,transparent)_5px_6px)] text-muted-foreground'

// ---------- A shift ----------

interface ShiftBlockProps extends ComponentProps<'button'> {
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
export function ShiftBlock({
  look,
  isSick = false,
  warning,
  dragState,
  className,
  style,
  children,
  ...props
}: ShiftBlockProps) {
  const { t } = useTranslation()
  const classes = cn(
    blockLook,
    'relative w-full min-w-0 flex-col items-start justify-center border',
    isSick ? cn('border-transparent', hatched) : colorsOf(look),
    dragState === 'faded' && 'opacity-40',
    dragState === 'preview' && 'pointer-events-none z-10 shadow-md ring-2 ring-ring',
    className,
  )
  const sized = { height: BLOCK_HEIGHT, ...style }
  const content = (
    <>
      {/* sticky: when a part of the shift is off the screen, you can still read it (--sticky-left: see RosterTable) */}
      <span className="sticky left-(--sticky-left) max-w-full">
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
          <span className="right-(--sticky-right) @min-[10rem]:sticky">
            {isSick ? <Ban className="size-3.5" /> : <TriangleAlert className="size-3.5 text-destructive" />}
          </span>
        </span>
      )}
      {children}
    </>
  )

  if (!props.onClick) {
    return (
      <div className={classes} style={sized}>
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
      style={sized}
      {...props}
    >
      {content}
    </button>
  )
}

// ---------- When someone can't work ----------

interface UnavailableBlockProps {
  availability: DayHours
  className?: string
  // E.g. where it is in the Day view
  style?: CSSProperties
}

// Diagonal lines for the time that someone can't work. For the whole day it also says "Unavailable", with
// "Every week" or the reason below it. For a part of the day the lines say enough, and often there is no room.
// A span and not a div, so it can be inside a button
export function UnavailableBlock({ availability, className, style }: UnavailableBlockProps) {
  const { t } = useTranslation()
  const text = useRosterText()

  return (
    <span className={cn(blockLook, 'items-center', hatched, className)} style={{ height: BLOCK_HEIGHT, ...style }}>
      {availability.hours.length === 0 && (
        // sticky: stays next to the names when you scroll (--sticky-left: see RosterTable)
        <span className="sticky left-(--sticky-left) flex min-w-0 items-center gap-2">
          {/* In a narrow block the text is more important than the icon */}
          <Ban aria-hidden className="hidden size-3.5 shrink-0 @min-[7rem]:block" />
          <span className="min-w-0">
            <span className="block truncate font-medium">{t('roster.unavailable')}</span>
            <span className="block truncate">{text.unavailable(availability)}</span>
          </span>
        </span>
      )}
    </span>
  )
}

// ---------- To add a shift ----------

// What you see when you point at an empty place: click, and you add a shift there.
// The element around it needs the class group/add, because that one knows if you point at it
export function PlusTile() {
  return (
    <span className="flex h-full w-full items-center justify-center rounded-md group-hover/add:bg-muted">
      <Plus className="size-4 text-muted-foreground opacity-0 group-hover/add:opacity-100 group-focus-visible/add:opacity-100" />
    </span>
  )
}
