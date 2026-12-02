// Brings the database up to date with all migrations in api/drizzle/.
// Locally with `npm run db:migrate`, on Railway with `npm run db:deploy` before every deploy
import { env } from '../lib/env.ts'
import { runMigrations } from './migrate.ts'

await runMigrations(env.DATABASE_URL)
console.log(`Database on ${new URL(env.DATABASE_URL).hostname} is up to date`)
