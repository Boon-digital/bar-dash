import { recreateDatabase } from '../src/db/migrate.ts'
import { testDatabaseUrl } from './database-url.ts'

export default async function setup() {
  await recreateDatabase(testDatabaseUrl)
}
