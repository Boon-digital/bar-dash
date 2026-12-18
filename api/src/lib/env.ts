import 'dotenv/config'
import { z } from 'zod'

// Empty counts as not set, e.g. "RESEND_API_KEY=" in the env file
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional())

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

  // Sending email via Resend, the same as Miceflow. Without all three the app still starts, but no email goes out:
  // the email log then says "not set up". That way a forgotten setting can never email the real staff
  RESEND_API_KEY: optional(z.string()),
  // Who it comes from, e.g. "Café De Kroeg <rooster@dekroeg.nl>". The domain must be verified in Resend
  EMAIL_FROM: optional(z.string()),
  // On your own computer and on staging: your own address. Every email then goes there, never to the staff.
  // Only production says "off": then emails go to the real people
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
