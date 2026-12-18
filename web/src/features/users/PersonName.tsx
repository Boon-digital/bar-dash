import type { ReactNode } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { initials } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Props {
  name: string
  children?: ReactNode
  className?: string
}

export function PersonName({ name, children, className }: Props) {
  return (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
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
