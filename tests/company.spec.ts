import { expect, test } from '@playwright/test'
import { adminStorage } from './auth.ts'

test.use({ storageState: adminStorage })

// This test never saves: it uses your local database, so it would change your own bar
test('shows everything about the bar on one page, and cancelling changes nothing', async ({ page }) => {
  await page.goto('/roster')
  await page.getByRole('link', { name: 'Company' }).click()
  await expect(page).toHaveURL('/company')

  // The details
  const details = page.getByRole('dialog', { name: 'Edit details' })
  await page.getByRole('button', { name: 'Edit details' }).click()
  await details.getByLabel('Address').fill('Not saved street 1')
  await details.getByRole('button', { name: 'Cancel' }).click()
  await expect(details).toBeHidden()
  await expect(page.getByText('Not saved street 1')).toBeHidden()

  // A position
  const position = page.getByRole('dialog', { name: 'Add position' })
  await page.getByRole('button', { name: 'Add position' }).click()
  await position.getByLabel('Name').fill('Not saved')
  await position.getByRole('button', { name: 'Cancel' }).click()
  await expect(position).toBeHidden()

  // A day of the normal week
  const friday = page.getByRole('button', { name: /, Friday/ })
  const hours = await friday.textContent()
  const day = page.getByRole('dialog', { name: 'Friday' })
  await friday.click()
  await day.getByRole('switch').click()
  await day.getByRole('button', { name: 'Cancel' }).click()
  await expect(day).toBeHidden()
  await expect(friday).toHaveText(hours!)

  // An exception: Until moves along with From
  const exception = page.getByRole('dialog', { name: 'Add exception' })
  await page.getByRole('button', { name: 'Add exception' }).click()
  await exception.getByLabel('From').click()
  await page.getByRole('button', { name: 'Go to the Next Month' }).click()
  await page.getByRole('grid').getByRole('button', { name: /15/ }).click()
  await expect(exception.getByLabel('From')).toContainText(' 15 ')
  await expect(exception.getByLabel('Until')).toContainText(' 15 ')
  await exception.getByRole('button', { name: 'Cancel' }).click()
  await expect(exception).toBeHidden()
})
