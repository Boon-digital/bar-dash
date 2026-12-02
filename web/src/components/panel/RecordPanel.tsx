import { useEffect, useRef, useState, type ReactNode } from 'react'
import { XIcon, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'

// Opens and closes the panel with its slide animation.
// Base UI only slides in when `open` changes from false to true, so we start closed and open one frame later.
// And onClose navigates away, which removes the panel at once, so we only call it after the slide-out has finished
export function usePanel(onClose: () => void) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpen(true))

    return () => cancelAnimationFrame(frame)
  }, [])

  return { open, close: () => setOpen(false), onClosed: onClose }
}

interface Props {
  panel: ReturnType<typeof usePanel>
  title: string
  // In front of the title: what kind of record this is, as an icon and in words for screen readers, e.g. "User"
  icon?: LucideIcon
  kind?: string
  // Next to the close button, e.g. Edit
  actions?: ReactNode
  // There are unsaved changes: ask before closing
  confirmClose?: boolean
  children: ReactNode
}

// The floating panel from the right with the details of one record, while the list stays visible behind it
export function RecordPanel({ panel, title, icon: Icon, kind, actions, confirmClose = false, children }: Props) {
  const { t } = useTranslation()
  const [askDiscard, setAskDiscard] = useState(false)
  const keepEditing = useRef<HTMLButtonElement>(null)

  function handleOpenChange(open: boolean) {
    if (open) return

    if (confirmClose) setAskDiscard(true)
    else panel.close()
  }

  return (
    <Sheet
      open={panel.open}
      onOpenChange={handleOpenChange}
      // Runs when the slide-in or slide-out has finished
      onOpenChangeComplete={(open) => !open && panel.onClosed()}
    >
      {/* 1rem of space around it. With the data-[side=right]: prefix, so these replace the sheet's own sizes */}
      <SheetContent
        showCloseButton={false}
        className="gap-0 overflow-hidden rounded-xl border data-[side=right]:inset-y-4 data-[side=right]:right-4 data-[side=right]:h-[calc(100svh-2rem)] data-[side=right]:w-[calc(100vw-2rem)] data-[side=right]:sm:max-w-xl"
      >
        <SheetHeader className="flex-row items-center gap-2 border-b bg-sidebar">
          {Icon && <Icon className="size-4.5 shrink-0 text-muted-foreground" aria-hidden />}
          {/* min-w-0 flex-1: takes the room that is left, so a long title wraps instead of pushing the buttons out */}
          <SheetTitle className="min-w-0 flex-1 text-lg">
            {kind && <span className="sr-only">{kind}: </span>}
            {title}
          </SheetTitle>
          {actions}
          <SheetClose render={<Button variant="ghost" className="cursor-pointer" size="icon-sm" />}>
            <XIcon />
            <span className="sr-only">{t('common.close')}</span>
          </SheetClose>
        </SheetHeader>

        {/* Only this part scrolls, the header stays put. A form scrolls inside itself, so its buttons stay put too */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>

        <AlertDialog open={askDiscard} onOpenChange={setAskDiscard}>
          {/* Keep editing is the main button and has the focus: pressing Enter too fast does not lose your work */}
          <AlertDialogContent initialFocus={keepEditing}>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('discard.title')}</AlertDialogTitle>
              <AlertDialogDescription>{t('discard.description')}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  setAskDiscard(false)
                  panel.close()
                }}
              >
                {t('discard.discard')}
              </AlertDialogAction>
              <AlertDialogCancel ref={keepEditing} variant="default">
                {t('discard.keepEditing')}
              </AlertDialogCancel>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  )
}
