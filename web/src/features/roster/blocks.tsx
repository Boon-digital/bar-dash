import type { ComponentProps, CSSProperties, ReactNode } from 'react'
import { Ban, Lock, Plus, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { BLOCK_HEIGHT, blockLook, hatched } from '@/features/hours/block-styles'
import type { DayHours } from '@/features/hours/hours'
import { shiftBackgrounds, shiftColors } from '@/features/positions/colors'
import { cn } from '@/lib/utils'
import type { ShiftLook } from './roster'
import { timesText, useRosterText } from './roster-text'

// ---------- A shift ----------

interface ShiftBlockProps extends ComponentProps<'button'> {
  look: ShiftLook
  isSick?: boolean
  warning?: string
  // Published. It can still change
  hasLock?: boolean
  dragState?: 'faded' | 'preview'
}

function colorsOf({ position, status }: ShiftLook) {
  const color = position?.color

  return cn(
    color ? shiftColors[color] : 'border-foreground/40',
    status === 'draft' ? 'border-dashed bg-background' : color && shiftBackgrounds[color],
  )
}

export function ShiftBlock({
  look,
  isSick = false,
  warning,
  hasLock = false,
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
      {/* sticky: stays readable when partly off screen (--sticky-left: see RosterTable) */}
      <span className="sticky left-(--sticky-left) max-w-full">
        <span className={cn('block truncate font-semibold tabular-nums', hasLock && 'pr-1.5')}>
          {isSick ? t('roster.sick') : timesText(look)}
        </span>
        <span className={cn('block truncate', warning && 'pr-4')}>
          {isSick ? timesText(look) : look.position?.name}
        </span>
      </span>
      {(isSick || hasLock) && (
        // The lock is small and far in the corner: the end time must stay readable
        <Corner className={hasLock ? 'inset-x-1 top-1' : 'inset-x-1.5 top-1.5'}>
          {isSick && <Ban className="size-3.5" />}
          {hasLock && <Lock className="size-2.5 opacity-70" />}
        </Corner>
      )}
      {warning && !isSick && (
        <Corner className="inset-x-1.5 bottom-1.5">
          <TriangleAlert className="size-3.5 text-destructive" />
        </Corner>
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

// Icons on the right of a block. aria-hidden: the label of the block says it too
function Corner({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span aria-hidden className={cn('pointer-events-none absolute flex justify-end', className)}>
      <span className="right-(--sticky-right) flex gap-1 @min-[10rem]:sticky">{children}</span>
    </span>
  )
}

// ---------- When someone can't work ----------

interface UnavailableBlockProps {
  availability: DayHours
  className?: string
  style?: CSSProperties
}

// A span, not a div, so it can be inside a button
export function UnavailableBlock({ availability, className, style }: UnavailableBlockProps) {
  const { t } = useTranslation()
  const text = useRosterText()

  return (
    <span className={cn(blockLook, 'items-center', hatched, className)} style={{ height: BLOCK_HEIGHT, ...style }}>
      {availability.hours.length === 0 && (
        <span className="sticky left-(--sticky-left) flex min-w-0 items-center gap-2">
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

// The parent needs the class group/add
export function PlusTile() {
  return (
    <span className="flex h-full w-full items-center justify-center rounded-md group-hover/add:bg-muted">
      <Plus className="size-4 text-muted-foreground opacity-0 group-hover/add:opacity-100 group-focus-visible/add:opacity-100" />
    </span>
  )
}
