import { expect, test } from '@playwright/test'
import { adminStorage } from './auth.ts'

test.use({ storageState: adminStorage })

// Far away, so there is nothing planned yet. A Wednesday
const day = '2099-12-23'

// This test never saves: it uses your local database, so it would change your own roster
test('plans a shift with the mouse, and cancelling changes nothing', async ({ page }) => {
  const dialog = page.getByRole('dialog', { name: 'Add shift' })
  const cancel = async () => {
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toBeHidden()
  }

  // Week: click an empty cell
  await page.goto(`/roster?date=${day}`)
  await page.getByRole('button', { name: 'Add shift for E2E Admin, Wed 23 Dec' }).click()
  await expect(dialog.getByRole('combobox', { name: 'Person' })).toContainText('E2E Admin')
  await cancel()

  // The header of a day opens that day, and the address remembers it
  await page.getByRole('button', { name: /^Wed 23/ }).click()
  await expect(page).toHaveURL(`/roster?date=${day}&view=day`)
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Day' })).toHaveAttribute('aria-selected', 'true')

  // Day: pick how many hours you see. The rest is a scroll away, and the browser remembers it
  const zoom = (name: string) => page.getByRole('radio', { name })
  await zoom('6h').click()
  await page.reload()
  await expect(zoom('6h')).toBeChecked()
  await zoom('12h').click()

  // Draw a shift of two hours. The first hours are off the screen, because the day opens at the opening time
  const row = page.getByRole('row', { name: /E2E Admin/ })
  const hours = page.getByRole('columnheader', { name: /^\d\d:00$/ })
  // Read them now: behind an open dialog you can't find them by their role
  const [start, end] = [await hours.nth(5).textContent(), await hours.nth(7).textContent()]
  const from = (await hours.nth(5).boundingBox())!
  const to = (await hours.nth(7).boundingBox())!
  const { y, height } = (await row.boundingBox())!
  await page.mouse.move(from.x + 1, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + 1, y + height / 2, { steps: 5 })
  // The dialog only opens when you let go
  await expect(dialog).toBeHidden()
  await page.mouse.up()
  await expect(dialog.getByRole('combobox', { name: 'Start' })).toContainText(start!)
  await expect(dialog.getByRole('combobox', { name: 'End' })).toContainText(end!)
  await cancel()

  // Nothing is left of it
  await expect(row.getByRole('button')).toHaveCount(0)
})
