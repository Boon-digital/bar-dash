import path from 'node:path'
import { defineConfig } from 'vitest/config'
import { testDatabaseUrl } from './tests/database-url.ts'

export default defineConfig({
  resolve: {
    alias: { '@bardash/shared': path.resolve(import.meta.dirname, '../shared/src/index.ts') },
  },
  test: {
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      DATABASE_URL: testDatabaseUrl,
      APP_URL: 'http://localhost:5180',
      SESSION_SECRET: 'test-secret-that-is-at-least-32-characters',
      GOOGLE_CLIENT_ID: 'test',
      GOOGLE_CLIENT_SECRET: 'test',
      MICROSOFT_CLIENT_ID: 'test',
      MICROSOFT_CLIENT_SECRET: 'test',
      // Never send real email from a test, also when your env file has a Resend key. Empty = not set
      RESEND_API_KEY: '',
      EMAIL_FROM: '',
      EMAIL_REDIRECT_TO: '',
    },
    globalSetup: ['./tests/global-setup.ts'],
    // All test files share one test database, so run them one after another
    fileParallelism: false,
  },
})
