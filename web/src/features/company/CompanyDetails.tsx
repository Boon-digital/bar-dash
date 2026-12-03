import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ErrorState } from '@/components/states/ErrorState'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { companyQuery } from './api'
import { CompanyDetailsForm } from './CompanyDetailsForm'

// The tab Details of the Company page
export function CompanyDetails() {
  const { t } = useTranslation()
  const company = useQuery(companyQuery)

  if (company.isPending) {
    return <Skeleton className="h-96 max-w-3xl" aria-busy="true" aria-label={t('company.details.loading')} />
  }

  if (company.isError) {
    return (
      <ErrorState
        title={t('company.details.loadFailed')}
        error={company.error}
        onRetry={() => void company.refetch()}
      />
    )
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader className="border-b">
        <CardTitle>{t('company.tabs.details')}</CardTitle>
        <CardDescription>{t('company.details.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <CompanyDetailsForm company={company.data} />
      </CardContent>
    </Card>
  )
}
