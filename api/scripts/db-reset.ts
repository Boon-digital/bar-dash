// Empties the local database and runs all migrations again
import { recreateDatabase } from '../src/db/migrate.ts'
import { env } from '../src/lib/env.ts'
import { onlyLocal } from './only-local.ts'

onlyLocal('db:reset')
await recreateDatabase(env.DATABASE_URL)
console.log('The database is empty and up to date')
