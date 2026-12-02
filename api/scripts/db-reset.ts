// Empties your local database and runs all migrations again. Afterwards, invite yourself again
// with `npm run user:add`.
//   npm run db:reset
import { recreateDatabase } from '../src/db/migrate.ts'
import { env } from '../src/lib/env.ts'

// Only on your own computer: on staging or production this would throw away all data
const host = new URL(env.DATABASE_URL).hostname

if (!['localhost', '127.0.0.1'].includes(host)) {
  console.error(`db:reset only works on a database on your own computer, not on ${host}`)
  process.exit(1)
}

await recreateDatabase(env.DATABASE_URL)
console.log('The database is empty and up to date')
