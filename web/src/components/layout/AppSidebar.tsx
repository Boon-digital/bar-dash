import { Link, useRouterState, type LinkProps } from '@tanstack/react-router'
import type { ParseKeys } from 'i18next'
import { CalendarCheck, CalendarClock, CalendarDays, Users, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { can, type Permission, type User } from '@bardash/shared'
import { BarDashLogo } from './BarDashLogo'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { UserMenu } from './UserMenu'

interface NavItem {
  // The name of the text in src/locales/
  title: ParseKeys
  to: NonNullable<LinkProps['to']>
  icon: LucideIcon
  // The right you need to see this item
  permission: Permission
}

const mainItems: NavItem[] = [
  { title: 'menu.reservations', to: '/reservations', icon: CalendarDays, permission: 'reservations' },
]

const teamItems: NavItem[] = [
  { title: 'menu.roster', to: '/roster', icon: CalendarClock, permission: 'roster.view' },
  { title: 'menu.availability', to: '/availability', icon: CalendarCheck, permission: 'availability' },
  { title: 'menu.users', to: '/users', icon: Users, permission: 'users' },
]

export function AppSidebar({ user, onOpenSettings }: { user: User; onOpenSettings: () => void }) {
  const { t } = useTranslation()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-1">
            {/* Hidden when collapsed, so only the button to open the menu again is left */}
            <div className="flex h-12 flex-1 items-center gap-2 px-2 group-data-[collapsible=icon]:hidden">
              <BarDashLogo className="size-8 shrink-0" />
              <span className="font-semibold">BarDash</span>
            </div>
            <SidebarTrigger className="size-8 shrink-0 cursor-pointer" />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavGroup items={mainItems} user={user} />
        <NavGroup label={t('menu.team')} items={teamItems} user={user} />
      </SidebarContent>

      <SidebarFooter>
        <UserMenu user={user} onOpenSettings={onOpenSettings} />
      </SidebarFooter>
    </Sidebar>
  )
}

function NavGroup({ label, items, user }: { label?: string; items: NavItem[]; user: User }) {
  const { t } = useTranslation()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const { isMobile, setOpenMobile } = useSidebar()
  const allowedItems = items.filter((item) => can(user.role, item.permission))

  // Nothing in this group for you? Then no empty group with only a label either
  if (allowedItems.length === 0) return null

  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {allowedItems.map((item) => (
            <SidebarMenuItem key={item.title}>
              {/* render: the menu button is drawn as a router Link. On a phone the menu covers the page,
                  so close it after you pick something */}
              <SidebarMenuButton
                render={<Link to={item.to} onClick={() => isMobile && setOpenMobile(false)} />}
                isActive={pathname.startsWith(item.to)}
                tooltip={t(item.title)}
              >
                <item.icon />
                <span>{t(item.title)}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
