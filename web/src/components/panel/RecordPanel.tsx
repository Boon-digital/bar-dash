import { useEffect, useState, type ReactNode } from 'react'
import { XIcon, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DiscardDialog } from '@/components/form/DiscardDialog'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'

// Base UI only slides in when `open` goes from false to true, so open one frame later.
// onClose removes the panel, so call it after the slide-out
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
  icon?: LucideIcon
  kind?: string
  actions?: ReactNode
  confirmClose?: boolean
  children: ReactNode
}

export function RecordPanel({ panel, title, icon: Icon, kind, actions, confirmClose = false, children }: Props) {
  const { t } = useTranslation()
  const [askDiscard, setAskDiscard] = useState(false)

  function handleOpenChange(open: boolean) {
    if (open) return

    if (confirmClose) setAskDiscard(true)
    else panel.close()
  }

  return (
    <Sheet open={panel.open} onOpenChange={handleOpenChange} onOpenChangeComplete={(open) => !open && panel.onClosed()}>
      {/* data-[side=right]: replaces the sheet's own sizes */}
      <SheetContent
        showCloseButton={false}
        className="gap-0 overflow-hidden rounded-xl border data-[side=right]:inset-y-4 data-[side=right]:right-4 data-[side=right]:h-[calc(100svh-2rem)] data-[side=right]:w-[calc(100vw-2rem)] data-[side=right]:sm:max-w-xl"
      >
        <SheetHeader className="flex-row items-center gap-2 border-b bg-sidebar">
          {Icon && <Icon className="size-4.5 shrink-0 text-muted-foreground" aria-hidden />}
          {/* min-w-0 flex-1: a long title wraps instead of pushing the buttons out */}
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

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>

        <DiscardDialog
          open={askDiscard}
          onKeepEditing={() => setAskDiscard(false)}
          onDiscard={() => {
            setAskDiscard(false)
            panel.close()
          }}
        />
      </SheetContent>
    </Sheet>
  )
}
