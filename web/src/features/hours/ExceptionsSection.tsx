import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { HoursException, HoursOwner } from '@bardash/shared'
import { DataTable, DataTableRow } from '@/components/layout/DataTable'
import { Section } from '@/components/layout/Section'
import { Button } from '@/components/ui/button'
import { TableCell, TableHead } from '@/components/ui/table'
import { PersonName } from '@/features/users/PersonName'
import { cn } from '@/lib/utils'
import { ExceptionDialog } from './ExceptionDialog'
import { exceptionHours, hasNames, type HoursKind } from './hours'
import { formatDates, useHoursText, useReasonText } from './hours-text'

interface Props {
  kind: HoursKind
  owners: HoursOwner[]
  today: string
}

export function ExceptionsSection({ kind, owners, today }: Props) {
  const { t } = useTranslation()
  const [adding, setAdding] = useState(false)
  const rows = owners
    .flatMap((owner) => owner.exceptions.map((exception) => ({ owner, exception })))
    .sort((a, b) => a.exception.startDate.localeCompare(b.exception.startDate))

  return (
    <Section
      title={t('exceptions.title')}
      action={
        <ExceptionDialog
          kind={kind}
          owners={owners}
          today={today}
          open={adding}
          onOpenChange={setAdding}
          trigger={
            <Button size="sm" aria-label={t('exceptions.add.title')}>
              <Plus />
              {t('exceptions.add.button')}
            </Button>
          }
        />
      }
    >
      {rows.length === 0 ? (
        <p className="py-4 text-muted-foreground">{t(`${kind}.noExceptions`)}</p>
      ) : (
        <DataTable
          headerClassName="@max-xl:hidden"
          header={
            <>
              {/* As wide as the names in WeekSection and the roster, so they line up */}
              {hasNames(kind) && <TableHead className="w-48">{t(`${kind}.owner`)}</TableHead>}
              <TableHead className="w-50">{t('exceptions.date')}</TableHead>
              <TableHead className="w-33">{t('exceptions.hours')}</TableHead>
              <TableHead>{t('exceptions.reason')}</TableHead>
            </>
          }
        >
          {rows.map(({ owner, exception }) => (
            <ExceptionRow key={exception.id} kind={kind} owner={owner} exception={exception} today={today} />
          ))}
        </DataTable>
      )}
    </Section>
  )
}

interface RowProps {
  kind: HoursKind
  owner: HoursOwner
  exception: HoursException
  today: string
}

const cell = 'wrap-anywhere whitespace-normal @max-xl:py-0'

function ExceptionRow({ kind, owner, exception, today }: RowProps) {
  const hoursText = useHoursText(kind)
  const reasonText = useReasonText()
  const [open, setOpen] = useState(false)
  const withNames = hasNames(kind)

  return (
    <>
      <DataTableRow
        onOpen={() => setOpen(true)}
        className="@max-xl:grid @max-xl:h-auto @max-xl:grid-cols-[minmax(0,1fr)_auto] @max-xl:items-center @max-xl:py-2"
      >
        {withNames && (
          <TableCell className={cell}>
            {/* max-w: a long name ends with "…" instead of widening the cell */}
            <PersonName name={owner.name} className="max-w-44" />
          </TableCell>
        )}
        <TableCell className={cn(cell, 'col-start-1', withNames ? 'text-muted-foreground' : 'font-medium')}>
          {formatDates(exception)}
        </TableCell>
        <TableCell className={cn(cell, 'col-start-2 row-start-1 tabular-nums', withNames && 'row-span-2')}>
          {hoursText(exceptionHours(exception))}
        </TableCell>
        <TableCell className={cn(cell, 'col-span-full')}>{reasonText(exception.reason)}</TableCell>
      </DataTableRow>
      {/* Next to the row, not in it: a click in the dialog would also click the row */}
      <ExceptionDialog
        kind={kind}
        owners={[owner]}
        exception={exception}
        today={today}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  )
}
