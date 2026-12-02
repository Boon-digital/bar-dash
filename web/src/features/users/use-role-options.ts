import { useTranslation } from 'react-i18next'
import { userRoles } from '@bardash/shared'

// For a dropdown with all roles
export function useRoleOptions() {
  const { t } = useTranslation()

  return userRoles.map((role) => ({ value: role, label: t(`roles.${role}`) }))
}
