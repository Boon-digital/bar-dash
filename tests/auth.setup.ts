import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { expect, test as setup } from '@playwright/test'
import { adminStorage } from './auth.ts'

// Runs once before the tests: logs in as a test admin and saves the cookie (see auth.ts).
// The scripts use the same database as the app: the api settings file locally, the CI settings in CI
const email = 'e2e-admin@bardash.test'

function npmRun(...args: string[]) {
  return execFileSync('npm', ['run', '-s', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

setup('log in as the test admin', async ({ page }) => {
  try {
    npmRun('user:add', '--', '--email', email, '--name', 'E2E Admin', '--role', 'admin')
  } catch {
    // Already exists from an earlier run. The role can be different by now, and a developer is not in the roster
    npmRun('user:role', '--', '--email', email, '--role', 'admin')
  }
  const token = /set-password#(\S+)/.exec(npmRun('user:password-link', '--', '--email', email))?.[1]
  expect(token, 'the script should print a password link').toBeTruthy()

  // A new random password every run, so there is never a known admin password in the code
  const password = randomUUID()
  await page.goto(`/set-password#${token}`)
  await page.getByLabel('New password').fill(password)
  await page.getByLabel('Repeat password').fill(password)
  await page.getByRole('button', { name: 'Save password and log in' }).click()
  await expect(page).toHaveURL('/roster')

  // After reloading the app asks the server who you are, so this checks that the login cookie really works
  await page.reload()
  await expect(page.getByRole('button', { name: /e2e-admin@bardash.test/ })).toBeVisible()

  await page.context().storageState({ path: adminStorage })
})
