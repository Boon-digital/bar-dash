import { useTranslation } from 'react-i18next'
import type { UserRole } from '@bardash/shared'
import { Badge } from '@/components/ui/badge'

const variants = { developer: 'outline', admin: 'default', user: 'secondary' } as const

export function RoleBadge({ role }: { role: UserRole }) {
  const { t } = useTranslation()

  return <Badge variant={variants[role]}>{t(`roles.${role}`)}</Badge>
}
