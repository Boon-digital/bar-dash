import { expect, test } from '@playwright/test'
import { adminStorage } from './auth.ts'

test.use({ storageState: adminStorage })

// This test never saves: it uses your local database, so it would change your own people
test('shows when everyone can work, and cancelling changes nothing', async ({ page }) => {
  await page.goto('/roster')
  await page.getByRole('link', { name: 'Availability' }).click()
  await expect(page).toHaveURL('/availability')

  // The filter: only the people you pick
  await expect(page.getByRole('button', { name: /^E2E Admin, Friday/ })).toBeVisible()
  const everyone = await page.getByRole('button', { name: /, Friday/ }).count()
  await page.getByRole('button', { name: 'Filter people: Everyone' }).click()
  await page.getByRole('menuitemcheckbox', { name: 'E2E Admin' }).click()
  await expect(page.getByRole('button', { name: /, Friday/, includeHidden: true })).toHaveCount(1)
  await page.getByRole('menuitemcheckbox', { name: 'Everyone' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /, Friday/ })).toHaveCount(everyone)

  // A day of the normal week
  const friday = page.getByRole('button', { name: /^E2E Admin, Friday/ })
  const hours = await friday.textContent()
  const day = page.getByRole('dialog', { name: 'Friday' })
  await friday.click()
  await day.getByRole('switch').click()
  await day.getByRole('button', { name: 'Cancel' }).click()
  await expect(day).toBeHidden()
  await expect(friday).toHaveText(hours!)

  // An exception needs a person
  const exception = page.getByRole('dialog', { name: 'Add exception' })
  await page.getByRole('button', { name: 'Add exception' }).click()
  await exception.getByRole('button', { name: 'Save' }).click()
  await expect(exception.getByRole('alert')).toHaveText('Pick a person')
  await exception.getByRole('combobox', { name: 'Person' }).click()
  await page.getByRole('option', { name: 'E2E Admin' }).click()
  await expect(exception.getByRole('alert')).toBeHidden()
  await exception.getByRole('button', { name: 'Cancel' }).click()
  await expect(exception).toBeHidden()
})
