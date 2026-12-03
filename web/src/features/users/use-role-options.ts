import { useTranslation } from 'react-i18next'
import { visibleRoles, type User } from '@bardash/shared'

// For a dropdown with the roles you may give to someone
export function useRoleOptions(currentUser: User) {
  const { t } = useTranslation()

  return visibleRoles(currentUser.role).map((role) => ({ value: role, label: t(`roles.${role}`) }))
}
