import { expect, test } from '@playwright/test'

test('sends you to the login page when you are not logged in', async ({ page }) => {
  await page.goto('/reservations')

  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('link', { name: 'Continue with Google' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Continue with Microsoft' })).toBeVisible()
  await expect(page.getByLabel('Password')).toBeVisible()
})

test('explains why the login did not work', async ({ page }) => {
  await page.goto('/login?error=no-access')

  await expect(page.getByRole('alert')).toContainText('has not been invited')
})

test('the login buttons send you to Google and Microsoft', async ({ request }) => {
  // We only check the first step: logging in at Google itself needs a real account
  const google = await request.get('/api/auth/google', { maxRedirects: 0 })
  expect(google.status()).toBe(302)
  expect(google.headers().location).toContain('accounts.google.com')

  const microsoft = await request.get('/api/auth/microsoft', { maxRedirects: 0 })
  expect(microsoft.status()).toBe(302)
  expect(microsoft.headers().location).toContain('login.microsoftonline.com')
})

test('a password link that does not work explains what to do', async ({ page }) => {
  await page.goto('/set-password#not-a-real-token')

  await expect(page.getByRole('alert')).toContainText('Ask an admin for a new link')
})
