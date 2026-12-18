import 'dotenv/config'
import { z } from 'zod'

// Empty counts as not set
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional())

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3100),
  DATABASE_URL: z.url(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  APP_URL: z.url(),
  SESSION_SECRET: z.string().min(32, 'Use at least 32 characters, e.g. from `openssl rand -base64 32`'),

  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  MICROSOFT_CLIENT_ID: z.string().min(1),
  MICROSOFT_CLIENT_SECRET: z.string().min(1),
  MICROSOFT_TENANT_ID: z.string().min(1).default('common'),

  // Without all three, no email is sent
  RESEND_API_KEY: optional(z.string()),
  // e.g. "Café De Kroeg <rooster@dekroeg.nl>". The domain must be verified in Resend
  EMAIL_FROM: optional(z.string()),
  // All email goes to this address instead. Only production uses "off"
  EMAIL_REDIRECT_TO: optional(z.union([z.literal('off'), z.email()])),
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
