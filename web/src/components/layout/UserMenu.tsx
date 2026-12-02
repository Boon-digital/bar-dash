import { ChevronsUpDown, LogOut, Settings } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import type { User } from '@bardash/shared'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar'
import { logout } from '@/lib/auth'

export function UserMenu({ user, onOpenSettings }: { user: User; onOpenSettings: () => void }) {
  const { t } = useTranslation()
  const { isMobile, setOpenMobile } = useSidebar()

  function openSettings() {
    // On a phone the menu covers the page; close it so you see Settings
    if (isMobile) setOpenMobile(false)

    onOpenSettings()
  }

  async function handleLogout() {
    try {
      await logout()
    } catch {
      toast.error(t('menu.logOutFailed'))
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
            {/* Sidebar colours, not muted: in some themes (e.g. MX Brutalist) the sidebar is dark and the page light */}
            <Avatar className="size-8 rounded-lg after:rounded-lg after:border-sidebar-border">
              <AvatarFallback className="rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{user.name}</span>
              <span className="truncate text-xs text-sidebar-foreground/70">{user.email}</span>
            </div>
            <ChevronsUpDown className="ml-auto" />
          </DropdownMenuTrigger>

          <DropdownMenuContent side={isMobile ? 'top' : 'right'} align="end" className="min-w-56">
            <DropdownMenuItem onClick={openSettings}>
              <Settings />
              {t('menu.settings')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut />
              {t('menu.logOut')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

// "Ruben de Boer" → "RB", "Ruben" → "RU"
function initials(name: string) {
  const words = name.trim().split(/\s+/)
  const first = words[0] ?? ''
  const last = words.length > 1 ? (words.at(-1) ?? '') : ''

  return (first.charAt(0) + (last ? last.charAt(0) : first.charAt(1))).toUpperCase()
}
