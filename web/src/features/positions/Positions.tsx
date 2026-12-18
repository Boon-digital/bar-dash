import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { positionColors } from '@bardash/shared'
import { ErrorState } from '@/components/states/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { positionsQuery } from './api'
import { dotColors } from './colors'
import { PositionDialog } from './PositionDialog'

export function Positions() {
  const { t } = useTranslation()
  const positions = useQuery(positionsQuery)
  const freeColor = positionColors.find((color) => !positions.data?.some((position) => position.color === color))

  return (
    <section className="flex flex-col gap-3">
      <div className="flex min-h-7 items-center gap-3">
        <h2 className="min-w-0 flex-1 text-base font-medium">{t('positions.title')}</h2>
        {positions.data && (
          <PositionDialog
            newColor={freeColor}
            trigger={
              <Button variant="outline" size="sm" aria-label={t('positions.add.title')}>
                <Plus />
                {t('positions.add.button')}
              </Button>
            }
          />
        )}
      </div>
      {positions.isPending ? (
        <Skeleton className="h-8" aria-busy="true" aria-label={t('positions.loading')} />
      ) : positions.isError ? (
        <ErrorState
          title={t('positions.loadFailed')}
          error={positions.error}
          onRetry={() => void positions.refetch()}
        />
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-2">
          {positions.data.map((position) => (
            <li key={position.id} className="min-w-0">
              <PositionDialog
                position={position}
                // Every shift needs a position, so the last one stays
                isLast={positions.data.length === 1}
                trigger={
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-2"
                    aria-label={t('positions.edit.button', { name: position.name })}
                  >
                    <span className={cn('size-3 shrink-0 rounded-full', dotColors[position.color])} aria-hidden />
                    <span className="truncate">{position.name}</span>
                  </Button>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
