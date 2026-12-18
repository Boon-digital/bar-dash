import { expect, test } from '@playwright/test'
import { adminStorage } from './auth.ts'

test.use({ storageState: adminStorage })

const day = '2099-12-23'

// Never saves: it runs on your local database
test('plans a shift with the mouse, and cancelling changes nothing', async ({ page }) => {
  const dialog = page.getByRole('dialog', { name: 'Add shift' })
  const cancel = async () => {
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toBeHidden()
  }

  await page.goto(`/roster?date=${day}`)
  await page.getByRole('button', { name: 'Add shift for E2E Admin, Wed 23 Dec' }).click()
  await expect(dialog.getByRole('combobox', { name: 'Person' })).toContainText('E2E Admin')
  await cancel()

  await page.getByRole('button', { name: /^Wed 23/ }).click()
  await expect(page).toHaveURL(`/roster?date=${day}&view=day`)
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Day' })).toHaveAttribute('aria-selected', 'true')

  const zoom = (name: string) => page.getByRole('radio', { name })
  await zoom('6h').click()
  await page.reload()
  await expect(zoom('6h')).toBeChecked()
  await zoom('12h').click()

  const row = page.getByRole('row', { name: /E2E Admin/ })
  const hours = page.getByRole('columnheader', { name: /^\d\d:00$/ })
  // Read them now: behind an open dialog you can't find them by role
  const [start, end] = [await hours.nth(5).textContent(), await hours.nth(7).textContent()]
  const from = (await hours.nth(5).boundingBox())!
  const to = (await hours.nth(7).boundingBox())!
  const { y, height } = (await row.boundingBox())!
  await page.mouse.move(from.x + 1, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + 1, y + height / 2, { steps: 5 })
  await expect(dialog).toBeHidden()
  await page.mouse.up()
  await expect(dialog.getByRole('combobox', { name: 'Start' })).toContainText(start!)
  await expect(dialog.getByRole('combobox', { name: 'End' })).toContainText(end!)
  await cancel()

  await expect(row.getByRole('button')).toHaveCount(0)
})
