import { useQuery } from '@tanstack/react-query'
import { Info, Pencil, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { positionColors, type Position } from '@bardash/shared'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { positionsQuery } from './api'
import { dotColors } from './colors'
import { PositionDialog } from './PositionDialog'
import { RemovePositionButton } from './RemovePositionButton'

const grid = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-4'

// The tab Positions of the Company page
export function PositionsTab() {
  const { t } = useTranslation()
  const positions = useQuery(positionsQuery)

  return (
    <div className="flex flex-col gap-4">
      <p className="flex gap-2 rounded-lg border bg-card px-3 py-2 text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t('positions.explanation')}
      </p>
      {positions.isPending ? (
        <CardsSkeleton />
      ) : positions.isError ? (
        <ErrorState
          title={t('positions.loadFailed')}
          error={positions.error}
          onRetry={() => void positions.refetch()}
        />
      ) : (
        <PositionCards positions={positions.data} />
      )}
    </div>
  )
}

function PositionCards({ positions }: { positions: Position[] }) {
  const { t } = useTranslation()
  // Every shift needs a position, so the last one has to stay
  const isLast = positions.length === 1
  // A new position starts with a color that nobody has yet, so you only have to type a name
  const freeColor = positionColors.find((color) => !positions.some((position) => position.color === color))

  return (
    <>
      <ul className={grid}>
        {positions.map((position) => (
          <li key={position.id} className="flex items-center gap-3 rounded-xl border bg-card py-3 pr-3 pl-4">
            <span className={cn('size-3 shrink-0 rounded-full', dotColors[position.color])} aria-hidden />
            {/* min-w-0 flex-1: takes the room that is left, so a long name wraps instead of pushing the buttons out */}
            <span className="min-w-0 flex-1 text-base font-medium break-words">{position.name}</span>
            <div className="flex gap-1">
              <PositionDialog
                position={position}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('positions.edit.button', { name: position.name })}
                  >
                    <Pencil />
                  </Button>
                }
              />
              <RemovePositionButton position={position} disabled={isLast} />
            </div>
          </li>
        ))}
        <li>
          <PositionDialog
            newColor={freeColor}
            trigger={
              <Button variant="ghost" className="h-full min-h-13 w-full rounded-xl border-dashed border-border">
                <Plus />
                {t('positions.add.button')}
              </Button>
            }
          />
        </li>
      </ul>
      {isLast && <p className="text-muted-foreground">{t('positions.remove.last')}</p>}
    </>
  )
}

function CardsSkeleton() {
  const { t } = useTranslation()

  return (
    <div className={grid} aria-busy="true" aria-label={t('positions.loading')}>
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-13 rounded-xl" />
      ))}
    </div>
  )
}
