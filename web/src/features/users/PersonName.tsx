import type { ReactNode } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { initials } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Props {
  name: string
  // A small grey line below the name, e.g. the hours someone works this week
  children?: ReactNode
  className?: string
}

// Someone in a list: a circle with their initials, and their name. A long name ends with "…".
// The roster and the Availability page use it, so people look the same everywhere
export function PersonName({ name, children, className }: Props) {
  return (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
      {/* aria-hidden: only for the eye. A screen reader reads the name right after it */}
      <Avatar aria-hidden>
        <AvatarFallback className="text-xs">{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 leading-tight">
        <div className="truncate font-medium">{name}</div>
        {children && <div className="text-xs font-normal text-muted-foreground">{children}</div>}
      </div>
    </div>
  )
}
