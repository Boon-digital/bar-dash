import { CircleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { User } from '@bardash/shared'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { buttonVariants } from '@/components/ui/button'
import { FieldSeparator } from '@/components/ui/field'
import { AuthCard } from './AuthCard'
import { PasswordLoginForm } from './PasswordLoginForm'

export type LoginError = 'no-access' | 'failed'

export function LoginPage({ error, onLoggedIn }: { error?: LoginError; onLoggedIn: (user: User) => void }) {
  const { t } = useTranslation()

  return (
    <AuthCard title="BarDash" description={t('login.description')}>
      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t(`login.errors.${error}.title`)}</AlertTitle>
          <AlertDescription>{t(`login.errors.${error}.description`)}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-3">
        {/* Normal links, not fetch: the browser has to go to Google or Microsoft and come back.
            A plain <a> that only looks like a button, so screen readers still call it a link */}
        <a href="/api/auth/google" className={buttonVariants({ variant: 'outline' })}>
          {t('login.google')}
        </a>
        <a href="/api/auth/microsoft" className={buttonVariants({ variant: 'outline' })}>
          {t('login.microsoft')}
        </a>
      </div>
      <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">{t('login.orPassword')}</FieldSeparator>
      <PasswordLoginForm onLoggedIn={onLoggedIn} />
    </AuthCard>
  )
}
