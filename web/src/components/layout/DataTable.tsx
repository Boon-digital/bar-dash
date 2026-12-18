import type { ReactNode } from 'react'
import { Table, TableBody, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

interface Props {
  header: ReactNode
  headerClassName?: string
  children: ReactNode
}

export function DataTable({ header, headerClassName, children }: Props) {
  return (
    <div className="overflow-hidden rounded-xl border">
      <Table>
        <TableHeader className={cn('bg-sidebar', headerClassName)}>
          <TableRow className="hover:bg-transparent">{header}</TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  )
}

interface RowProps {
  onOpen: () => void
  className?: string
  children: ReactNode
}

export function DataTableRow({ onOpen, className, children }: RowProps) {
  return (
    // -outline-offset: the table border would cut off the outline
    <TableRow
      tabIndex={0}
      className={cn(
        'h-11 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
        className,
      )}
      onClick={onOpen}
      onKeyDown={(event) => event.key === 'Enter' && onOpen()}
    >
      {children}
    </TableRow>
  )
}
