// Runs new migrations before every deploy (npm run db:deploy)
import { env } from '../lib/env.ts'
import { runMigrations } from './migrate.ts'

await runMigrations(env.DATABASE_URL)
console.log(`Database on ${new URL(env.DATABASE_URL).hostname} is up to date`)
