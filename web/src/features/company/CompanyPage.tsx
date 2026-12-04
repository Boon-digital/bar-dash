import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { OpeningHours } from '@/features/opening-hours/OpeningHours'
import { Positions } from '@/features/positions/Positions'
import { CompanyDetails } from './CompanyDetails'

// Everything about the bar on one page. You read it here, and change it in a dialog
export function CompanyPage() {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader title={t('menu.company')} />
      {/* @container: look at the width of the page and not of the screen, because the menu also takes room */}
      <div className="@container">
        {/* Who the bar is (1/3), and next to it when it is open (2/3).
            They go below each other as soon as the seven days do not fit next to the card: 70rem */}
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 @min-[70rem]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <Card className="gap-5 bg-sidebar p-5">
            <CompanyDetails />
            <Separator />
            <Positions />
          </Card>
          <OpeningHours />
        </div>
      </div>
    </>
  )
}
