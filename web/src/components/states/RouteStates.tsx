import { Link, type ErrorComponentProps } from '@tanstack/react-router'
import { SearchX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'

// Shown by the router (see main.tsx) instead of a page

// The address does not exist
export function PageNotFound() {
  const { t } = useTranslation()

  return (
    <main className="p-4 md:p-6">
      <EmptyState
        icon={SearchX}
        title={t('pageError.notFoundTitle')}
        description={t('pageError.notFoundDescription')}
        action={
          <Link to="/" className={buttonVariants({ variant: 'outline' })}>
            {t('pageError.toStart')}
          </Link>
        }
      />
    </main>
  )
}

// Something broke while opening the page, e.g. the API is not running
export function PageError({ error }: ErrorComponentProps) {
  const { t } = useTranslation()

  return (
    <main className="p-4 md:p-6">
      <ErrorState title={t('pageError.title')} error={error} onRetry={() => window.location.reload()} />
    </main>
  )
}
