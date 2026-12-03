// Changes the role of someone who is already in the app. Needed once, to make the first developer:
// in the app only a developer can do that
//   npm run user:role -- --email ruben@example.com --role developer
import { parseArgs } from 'node:util'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { emailSchema, userRoleSchema, users } from '@bardash/shared'
import { db, pool } from '../src/db/index.ts'
import { notDeleted } from '../src/lib/soft-delete.ts'

const { values } = parseArgs({ options: { email: { type: 'string' }, role: { type: 'string' } } })

try {
  const { email, role } = z.object({ email: emailSchema, role: userRoleSchema }).parse(values)
  const [user] = await db
    .update(users)
    .set({ role })
    .where(and(eq(users.email, email), notDeleted(users)))
    .returning()

  if (!user) throw new Error(`There is no user with email ${email}. Add them first with npm run user:add`)

  console.log(`${user.email} is now ${user.role}`)
} catch (err) {
  console.error(err instanceof z.ZodError ? z.prettifyError(err) : err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  await pool.end()
}
