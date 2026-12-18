import { Outlet } from '@tanstack/react-router'
import type { CurrentUser } from '@bardash/shared'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { SettingsDialog, type SettingsSection } from '@/features/settings/SettingsDialog'
import { AppSidebar } from './AppSidebar'
import { ImpersonationBanner } from './ImpersonationBanner'

interface Props {
  user: CurrentUser
  settings?: SettingsSection
  onSettingsChange: (section: SettingsSection | undefined) => void
}

export function AppLayout({ user, settings, onSettingsChange }: Props) {
  return (
    <SidebarProvider>
      <AppSidebar user={user} onOpenSettings={() => onSettingsChange('appearance')} />
      {/* min-w-0: a wide table scrolls inside, instead of widening the page */}
      <SidebarInset className="min-w-0">
        {user.impersonating && <ImpersonationBanner name={user.name} />}
        <header className="flex h-12 shrink-0 items-center border-b px-4 md:hidden">
          <SidebarTrigger className="-ml-1" />
        </header>
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </SidebarInset>
      <SettingsDialog section={settings} onSectionChange={onSettingsChange} />
    </SidebarProvider>
  )
}
