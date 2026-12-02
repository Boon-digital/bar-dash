import type { UserRole } from '@bardash/shared'
import { Badge } from '@/components/ui/badge'
import { roleLabels } from './labels'

export function RoleBadge({ role }: { role: UserRole }) {
  return <Badge variant={role === 'admin' ? 'default' : 'secondary'}>{roleLabels[role]}</Badge>
}
