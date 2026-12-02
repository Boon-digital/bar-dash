import { CircleAlert } from 'lucide-react'
import type { User } from '@bardash/shared'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { buttonVariants } from '@/components/ui/button'
import { FieldSeparator } from '@/components/ui/field'
import { AuthCard } from './AuthCard'
import { PasswordLoginForm } from './PasswordLoginForm'

export type LoginError = 'no-access' | 'failed'

const errorMessages: Record<LoginError, { title: string; description: string }> = {
  'no-access': {
    title: 'No access',
    description: 'This account has not been invited to BarDash. Ask an admin to add you.',
  },
  failed: {
    title: 'Login failed',
    description: 'Something went wrong while logging in. Please try again.',
  },
}

export function LoginPage({ error, onLoggedIn }: { error?: LoginError; onLoggedIn: (user: User) => void }) {
  const message = error && errorMessages[error]

  return (
    <AuthCard title="BarDash" description="Log in with your work account">
      {message && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{message.title}</AlertTitle>
          <AlertDescription>{message.description}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-3">
        {/* Normal links, not fetch: the browser has to go to Google or Microsoft and come back.
            A plain <a> that only looks like a button, so screen readers still call it a link */}
        <a href="/api/auth/google" className={buttonVariants({ variant: 'outline' })}>
          Continue with Google
        </a>
        <a href="/api/auth/microsoft" className={buttonVariants({ variant: 'outline' })}>
          Continue with Microsoft
        </a>
      </div>
      <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">Or with a password</FieldSeparator>
      <PasswordLoginForm onLoggedIn={onLoggedIn} />
    </AuthCard>
  )
}
