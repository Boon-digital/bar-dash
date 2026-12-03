import { useBlocker } from '@tanstack/react-router'
import { DiscardDialog } from './DiscardDialog'

// Put this in a form that is on a page (not in a panel). As long as there are unsaved changes, it asks before you go
// to another page or tab, or press Back. When you reload or close the browser tab, the browser asks it itself
export function LeavePageGuard({ dirty }: { dirty: boolean }) {
  const blocker = useBlocker({
    // Opening Settings only changes the part after the "?" in the address. The form stays there, so nothing is lost
    shouldBlockFn: ({ current, next }) => dirty && current.pathname !== next.pathname,
    enableBeforeUnload: dirty,
    withResolver: true,
  })

  return (
    <DiscardDialog
      open={blocker.status === 'blocked'}
      onKeepEditing={() => blocker.reset?.()}
      onDiscard={() => blocker.proceed?.()}
    />
  )
}
