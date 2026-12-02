import { useTranslation } from 'react-i18next'
import type { UserRole } from '@bardash/shared'
import { Badge } from '@/components/ui/badge'

export function RoleBadge({ role }: { role: UserRole }) {
  const { t } = useTranslation()

  return <Badge variant={role === 'admin' ? 'default' : 'secondary'}>{t(`roles.${role}`)}</Badge>
}
