import path from 'node:path'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'

// The migrations that `npm run db:generate` writes. From src/db/ and from dist/db/ this is the same folder: api/drizzle/
const migrationsFolder = path.join(import.meta.dirname, '../../drizzle')

// Runs the migrations the database does not have yet. Drizzle keeps track of them in drizzle.__drizzle_migrations.
// Gets its own connection, so it also works in the test setup and before the app starts
export async function runMigrations(connectionString: string) {
  const pool = new pg.Pool({ connectionString })
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder })
  } finally {
    await pool.end()
  }
}

// Throws away all tables and data, then runs all migrations again. Only for your own database and the test database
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
