import { defineConfig, devices } from '@playwright/test'

// Locally we test against `npm run dev` (Vite on 5180). In CI against the built app, exactly like on Railway
const baseURL = process.env.CI ? 'http://localhost:3100' : 'http://localhost:5180'

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL, trace: 'on-first-retry' },
  projects: [
    // Logs in once (tests/auth.setup.ts); the other tests wait for it
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, dependencies: ['setup'] },
  ],
  webServer: {
    command: process.env.CI ? 'npm run start' : 'npm run dev',
    // Wait until the health check answers: then both the web app and the API are up
    url: `${baseURL}/api/health`,
    reuseExistingServer: !process.env.CI,
  },
})
