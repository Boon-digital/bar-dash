import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface Props extends Omit<ComponentProps<typeof Button>, 'aria-label' | 'title'> {
  label: string
}

export function IconButton({ label, children, ...props }: Props) {
  return (
    <Tooltip>
      {/* type="button": otherwise it submits the form */}
      <TooltipTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={label} {...props} />}>
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
