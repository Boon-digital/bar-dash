import { Palette, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { AppearanceSettings } from './AppearanceSettings'

// The parts of Settings, shown on the left. Add a new part here (e.g. profile)
export const settingsSections = ['appearance'] as const
export type SettingsSection = (typeof settingsSections)[number]

const sectionInfo: Record<SettingsSection, { label: string; icon: LucideIcon }> = {
  appearance: { label: 'Appearance', icon: Palette },
}

interface Props {
  // Which part is open; undefined = the dialog is closed
  section?: SettingsSection
  onSectionChange: (section: SettingsSection | undefined) => void
}

export function SettingsDialog({ section, onSectionChange }: Props) {
  return (
    <Dialog open={section !== undefined} onOpenChange={(open) => !open && onSectionChange(undefined)}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-3xl" aria-describedby={undefined}>
        <div className="flex max-h-[85svh] flex-col md:h-[32rem] md:flex-row">
          {/* On a phone the parts are a row above the content, on a bigger screen a column next to it */}
          <nav className="flex shrink-0 flex-col gap-2 border-b bg-muted/50 p-3 md:w-52 md:border-r md:border-b-0">
            <DialogTitle className="px-2 py-1 text-base">Settings</DialogTitle>
            <ul className="flex gap-1 md:flex-col">
              {settingsSections.map((id) => {
                const { label, icon: Icon } = sectionInfo[id]

                return (
                  <li key={id}>
                    <button
                      type="button"
                      aria-current={id === section ? 'page' : undefined}
                      onClick={() => onSectionChange(id)}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent [&_svg]:size-4',
                        id === section && 'bg-accent font-medium',
                      )}
                    >
                      <Icon />
                      {label}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
          <div className="flex-1 overflow-y-auto p-6">
            <h2 className="mb-6 text-lg font-semibold">{section && sectionInfo[section].label}</h2>
            {section === 'appearance' && <AppearanceSettings />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
