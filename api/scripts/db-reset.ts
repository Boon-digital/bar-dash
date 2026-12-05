// Empties your local database and runs all migrations again. Afterwards, invite yourself again
// with `npm run user:add`.
//   npm run db:reset
import { recreateDatabase } from '../src/db/migrate.ts'
import { env } from '../src/lib/env.ts'
import { onlyLocal } from './only-local.ts'

onlyLocal('db:reset')
await recreateDatabase(env.DATABASE_URL)
console.log('The database is empty and up to date')
