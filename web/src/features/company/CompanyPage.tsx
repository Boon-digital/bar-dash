import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/card'
import { OpeningHours } from '@/features/opening-hours/OpeningHours'
import { Positions } from '@/features/positions/Positions'
import { CompanyDetails } from './CompanyDetails'

export function CompanyPage() {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader title={t('menu.company')} />
      {/* @container: sizes follow the page, not the screen */}
      <div className="@container">
        {/* Below each other under 70rem, when the seven days no longer fit */}
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 @min-[70rem]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <Card className="gap-10 bg-background p-5">
            <CompanyDetails />
            <Positions />
          </Card>
          <OpeningHours />
        </div>
      </div>
    </>
  )
}
