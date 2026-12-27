import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { positiveColors } from '@/features/hours/block-styles'
import { cn } from '@/lib/utils'

// Takes the place of a button when its work is done: green, and nothing to click
export function DoneButton({ children }: { children: ReactNode }) {
  return (
    // Not faded like other disabled buttons: this is good news
    <Button variant="outline" disabled className={cn(positiveColors, 'disabled:opacity-100')}>
      {children}
    </Button>
  )
}
