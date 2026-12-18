import { Plus } from 'lucide-react'

// What you see when you point at an empty place: click, and you add a shift there. Both views use it.
// The element around it needs the class group/add, because that one knows if you point at it
export function PlusTile() {
  return (
    <span className="flex h-full w-full items-center justify-center rounded-md group-hover/add:bg-muted">
      <Plus className="size-4 text-muted-foreground opacity-0 group-hover/add:opacity-100 group-focus-visible/add:opacity-100" />
    </span>
  )
}
