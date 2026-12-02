import { sql } from 'drizzle-orm'
import { db } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'

export async function checkHealth() {
  try {
    await db.execute(sql`SELECT 1`)
  } catch (err) {
    throw new AppError('SERVICE_UNAVAILABLE', 'Database is not reachable', undefined, { cause: err })
  }

  return { ok: true }
}
