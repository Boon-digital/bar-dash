import { drizzle, type NodePgQueryResultHKT } from 'drizzle-orm/node-postgres'
import type { PgAsyncDatabase } from 'drizzle-orm/pg-core'
import pg from 'pg'
import { env } from '../lib/env.ts'

//pool is from pg a  postgresql package 
export const pool = new pg.Pool({ connectionString: env.DATABASE_URL })

export const db = drizzle({ client: pool })

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
export type Db = PgAsyncDatabase<NodePgQueryResultHKT>
