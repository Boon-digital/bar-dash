import type { ReactNode } from 'react'
import { Table, TableBody, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

interface Props {
  // The <TableHead>s
  header: ReactNode
  headerClassName?: string
  // The <DataTableRow>s
  children: ReactNode
}

// A table with a border and a colored header. Every list that you can click uses it, so they all look the same
export function DataTable({ header, headerClassName, children }: Props) {
  return (
    // overflow-hidden so the colored header follows the rounded corners
    <div className="overflow-hidden rounded-xl border">
      <Table>
        <TableHeader className={cn('bg-sidebar', headerClassName)}>
          {/* Without a hover color: you can't click the header */}
          <TableRow className="hover:bg-transparent">{header}</TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  )
}

interface RowProps {
  // A click anywhere in the row
  onOpen: () => void
  className?: string
  // The <TableCell>s
  children: ReactNode
}

export function DataTableRow({ onOpen, className, children }: RowProps) {
  return (
    // tabIndex and Enter: so it also works without a mouse.
    // The outline is inside the row (-outline-offset), because the border of the table cuts off the rest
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
