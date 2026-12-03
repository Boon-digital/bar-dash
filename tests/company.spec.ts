import { expect, test } from '@playwright/test'
import { adminStorage } from './auth.ts'

test.use({ storageState: adminStorage })

// This test never saves: it uses your local database, so it would change the name of your bar
test('asks before you leave the details without saving', async ({ page }) => {
  await page.goto('/roster')
  await page.getByRole('link', { name: 'Company' }).click()
  await expect(page).toHaveURL('/company/details')

  const address = page.getByLabel('Address')
  const question = page.getByRole('alertdialog', { name: 'Discard changes?' })
  await address.fill('Not saved street 1')

  await page.getByRole('link', { name: 'People' }).click()
  await question.getByRole('button', { name: 'Keep editing' }).click()
  await expect(question).toBeHidden()
  await expect(page).toHaveURL('/company/details')
  await expect(address).toHaveValue('Not saved street 1')

  // Also when you only go to another tab
  await page.getByRole('tab', { name: 'Positions' }).click()
  await question.getByRole('button', { name: 'Keep editing' }).click()
  await expect(question).toBeHidden()
  await expect(page.getByRole('tab', { name: 'Details' })).toHaveAttribute('aria-selected', 'true')
  await expect(address).toHaveValue('Not saved street 1')

  // Also with the Back button of the browser
  await page.goBack()
  await question.getByRole('button', { name: 'Keep editing' }).click()
  await expect(question).toBeHidden()
  await expect(address).toHaveValue('Not saved street 1')

  // Settings opens on top of the page, so the form is not lost and there is nothing to ask
  await page.getByRole('button', { name: /E2E Admin/ }).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Close' }).click()
  await expect(page).not.toHaveURL(/settings=/)
  await expect(question).toBeHidden()
  await expect(address).toHaveValue('Not saved street 1')

  await page.getByRole('link', { name: 'People' }).click()
  await question.getByRole('button', { name: 'Discard' }).click()
  await expect(page).toHaveURL('/users')

  // Nothing changed? Then you can just leave
  await page.getByRole('link', { name: 'Company' }).click()
  await expect(address).not.toHaveValue('Not saved street 1')
  await page.getByRole('tab', { name: 'Positions' }).click()
  await expect(page).toHaveURL('/company/positions')
  await expect(page.getByRole('button', { name: 'Add position' })).toBeVisible()
  await page.getByRole('link', { name: 'Roster' }).click()
  await expect(page).toHaveURL('/roster')
})
