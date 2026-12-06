import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface Props extends Omit<ComponentProps<typeof Button>, 'aria-label' | 'title'> {
  // What it does: it shows when you point at the button, and a screen reader reads it
  label: string
}

// A small button with only an icon. The name only shows when you point at it, so the screen stays calm
export function IconButton({ label, children, ...props }: Props) {
  return (
    <Tooltip>
      {/* type="button": in a form it must not save the form */}
      <TooltipTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={label} {...props} />}>
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
