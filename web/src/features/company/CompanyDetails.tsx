import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import type { Company } from '@bardash/shared'
import { ErrorState } from '@/components/states/ErrorState'
import { Skeleton } from '@/components/ui/skeleton'
import { companyQuery } from './api'
import { CompanyDetailsDialog } from './CompanyDetailsDialog'

const fields = ['legalName', 'address', 'timezone'] as const satisfies (keyof Company)[]

export function CompanyDetails() {
  const { t } = useTranslation()
  const company = useQuery(companyQuery)

  if (company.isPending) {
    return <Skeleton className="h-32" aria-busy="true" aria-label={t('company.details.loading')} />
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
    <section className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <h2 className="min-w-0 flex-1 text-xl leading-7 font-semibold break-words">{company.data.name}</h2>
        <CompanyDetailsDialog company={company.data} />
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
        {fields.map((field) => (
          // contents: the label and value sit in the columns of the list
          <div key={field} className="contents">
            <dt className="text-muted-foreground">{t(`company.details.${field}`)}</dt>
            <dd className="font-medium break-words">
              {company.data[field] || (
                <span className="font-normal text-muted-foreground">{t('company.details.empty')}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
