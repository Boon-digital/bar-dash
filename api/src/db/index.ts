import { drizzle, type NodePgQueryResultHKT } from 'drizzle-orm/node-postgres'
import type { PgAsyncDatabase } from 'drizzle-orm/pg-core'
import pg from 'pg'
import type { users } from '@bardash/shared'
import { env } from '../lib/env.ts'

// One set of connections for the whole API. The login sessions (lib/session.ts) use it too
export const pool = new pg.Pool({ connectionString: env.DATABASE_URL })

// The tables themselves are in shared/src/db/
export const db = drizzle({ client: pool })

// The `tx` in db.transaction(async (tx) => ...)
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
// The database or a transaction, for functions that work both inside and outside a transaction
export type Db = PgAsyncDatabase<NodePgQueryResultHKT>

// A user row as it is in the database (the API sends `User` from shared/ instead)
export type DbUser = typeof users.$inferSelect
