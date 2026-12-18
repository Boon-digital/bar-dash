import { Link, useRouterState, type LinkProps } from '@tanstack/react-router'
import type { ParseKeys } from 'i18next'
import { Building2, CalendarCheck, CalendarClock, Users, type LucideIcon } from 'lucide-react'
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
  title: ParseKeys
  to: NonNullable<LinkProps['to']>
  icon: LucideIcon
  permission: Permission
}

const staffItems: NavItem[] = [
  { title: 'menu.roster', to: '/roster', icon: CalendarClock, permission: 'roster.view' },
  { title: 'menu.availability', to: '/availability', icon: CalendarCheck, permission: 'availability' },
]

const adminItems: NavItem[] = [
  { title: 'menu.company', to: '/company', icon: Building2, permission: 'company' },
  { title: 'menu.users', to: '/users', icon: Users, permission: 'users' },
]

export function AppSidebar({ user, onOpenSettings }: { user: User; onOpenSettings: () => void }) {
  const { t } = useTranslation()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-1">
            <div className="flex h-12 flex-1 items-center gap-2 px-2 group-data-[collapsible=icon]:hidden">
              <BarDashLogo className="size-8 shrink-0" />
              <span className="font-semibold">BarDash</span>
            </div>
            <SidebarTrigger className="size-8 shrink-0 cursor-pointer" />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavGroup label={t('menu.staff')} items={staffItems} user={user} />
        <NavGroup label={t('menu.admin')} items={adminItems} user={user} />
      </SidebarContent>

      <SidebarFooter>
        <UserMenu user={user} onOpenSettings={onOpenSettings} />
      </SidebarFooter>
    </Sidebar>
  )
}

function NavGroup({ label, items, user }: { label: string; items: NavItem[]; user: User }) {
  const { t } = useTranslation()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const { isMobile, setOpenMobile } = useSidebar()
  const allowedItems = items.filter((item) => can(user.role, item.permission))

  if (allowedItems.length === 0) return null

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {allowedItems.map((item) => (
            <SidebarMenuItem key={item.title}>
              {/* render: the button is a router Link. Closes the menu on a phone */}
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
