import { recreateDatabase } from '../src/db/migrate.ts'
import { testDatabaseUrl } from './database-url.ts'

// Runs once before all tests: rebuild the test database from all migrations, so every run starts from the same tables
export default async function setup() {
  await recreateDatabase(testDatabaseUrl)
}
