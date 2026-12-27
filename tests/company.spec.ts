import { expect, test } from '@playwright/test'
import { adminStorage } from './auth.ts'

test.use({ storageState: adminStorage })

// Never saves: it runs on your local database
test('shows everything about the bar on one page, and cancelling changes nothing', async ({ page }) => {
  await page.goto('/roster')
  await page.getByRole('link', { name: 'Company' }).click()
  await expect(page).toHaveURL('/company')

  const details = page.getByRole('dialog', { name: 'Edit details' })
  await page.getByRole('button', { name: 'Edit details' }).click()
  await details.getByLabel('Address').fill('Not saved street 1')
  await details.getByRole('button', { name: 'Cancel' }).click()
  await expect(details).toBeHidden()
  await expect(page.getByText('Not saved street 1')).toBeHidden()

  const position = page.getByRole('dialog', { name: 'Add position' })
  await page.getByRole('button', { name: 'Add position' }).click()
  await position.getByLabel('Name').fill('Not saved')
  await position.getByRole('button', { name: 'Cancel' }).click()
  await expect(position).toBeHidden()

  const friday = page.getByRole('button', { name: /, Friday/ })
  const hours = await friday.textContent()
  const week = page.getByRole('dialog', { name: 'Opening hours' })
  await friday.click()
  await week.getByRole('combobox', { name: 'Friday', exact: true }).click()
  await page.getByRole('option', { name: 'Closed' }).click()
  await week.getByRole('button', { name: 'Cancel' }).click()
  await expect(week).toBeHidden()
  await expect(friday).toHaveText(hours!)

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
