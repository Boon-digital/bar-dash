import path from 'node:path'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'

// Resolves to api/drizzle/ from both src/db/ and dist/db/
const migrationsFolder = path.join(import.meta.dirname, '../../drizzle')

// Own connection, so it also works before the app starts
export async function runMigrations(connectionString: string) {
  const pool = new pg.Pool({ connectionString })
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder })
  } finally {
    await pool.end()
  }
}

// Drops all tables and runs all migrations again. Only for local and test databases
export async function recreateDatabase(connectionString: string) {
  const pool = new pg.Pool({ connectionString })
  try {
    await pool.query(
      'DROP SCHEMA IF EXISTS public CASCADE; DROP SCHEMA IF EXISTS drizzle CASCADE; CREATE SCHEMA public',
    )
  } finally {
    await pool.end()
  }
  await runMigrations(connectionString)
}
