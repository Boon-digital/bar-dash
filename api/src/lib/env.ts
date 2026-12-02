import 'dotenv/config'
import { z } from 'zod'

// All environment variables the API needs, checked once at startup.
// Is something missing or wrong? Then the app refuses to start, instead of failing later.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3100),
  DATABASE_URL: z.url(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  // The address of the app as the browser sees it. The login callbacks are built from it
  APP_URL: z.url(),
  SESSION_SECRET: z.string().min(32, 'Use at least 32 characters, e.g. from `openssl rand -base64 32`'),

  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  MICROSOFT_CLIENT_ID: z.string().min(1),
  MICROSOFT_CLIENT_SECRET: z.string().min(1),
  MICROSOFT_TENANT_ID: z.string().min(1).default('common'),
})

export type Env = z.infer<typeof envSchema>

function loadEnv(): Env {
  const result = envSchema.safeParse(process.env)

  if (!result.success) {
    console.error(`Invalid environment variables:\n${z.prettifyError(result.error)}`)
    process.exit(1)
  }

  return result.data
}

export const env = loadEnv()
