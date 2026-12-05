import { expect, test } from '@playwright/test'
import { adminStorage } from './auth.ts'

test.use({ storageState: adminStorage })

test('remembers the theme and mode after reloading', async ({ page }) => {
  await page.goto('/roster')
  await page.getByRole('button', { name: /e2e-admin@bardash.test/ }).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()

  const settings = page.getByRole('dialog', { name: 'Settings' })
  await expect(page).toHaveURL(/settings=appearance/)
  await settings.getByRole('radio', { name: 'Kiwi' }).click()
  await settings.getByRole('radio', { name: 'Dark', exact: true }).click()
  await page.reload()

  // Set before React starts (public/theme-init.js), and Settings is still open because it is in the URL
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'supabase')
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(settings.getByRole('radio', { name: 'Kiwi' })).toBeChecked()

  await settings.getByRole('button', { name: 'Close' }).click()
  await expect(page).not.toHaveURL(/settings=/)
})
