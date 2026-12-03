import type { ReactNode } from 'react'
import type { LinkProps } from '@tanstack/react-router'
import type { ParseKeys } from 'i18next'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

// Every tab is a page of its own, with its own address. A new tab: add it here, and its page in routes/_app/company/
const tabs = [
  { to: '/company/details', title: 'company.tabs.details' },
  { to: '/company/positions', title: 'company.tabs.positions' },
] as const satisfies {
  to: NonNullable<LinkProps['to']>
  title: ParseKeys
}[]
export type CompanyTab = (typeof tabs)[number]['to']

interface Props {
  // The address of the open tab
  openTab: string
  onOpenTab: (tab: CompanyTab) => void
  // The page of the open tab
  children: ReactNode
}

// The frame around every tab of the Company page: the title and the tabs
export function CompanyLayout({ openTab, onOpenTab, children }: Props) {
  const { t } = useTranslation()

  return (
    <Tabs value={openTab} onValueChange={onOpenTab} className="gap-0">
      <PageHeader title={t('menu.company')} description={t('company.description')} />
      {/* -mt-4: the tabs belong to the title, so they sit closer to it than the rest of a page does */}
      <div className="-mt-4 mb-6 border-b">
        <TabsList variant="header">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.to} value={tab.to} className="cursor-pointer">
              {t(tab.title)}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={openTab}>{children}</TabsContent>
    </Tabs>
  )
}
