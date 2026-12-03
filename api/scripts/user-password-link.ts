// Prints a one-time link where someone chooses a password. For when nobody can make one in the app,
// e.g. the very first developer, or the only admin forgot their password:
//   npm run user:password-link -- --email ruben@example.com
import { parseArgs } from 'node:util'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { emailSchema, users } from '@bardash/shared'
import { db, pool } from '../src/db/index.ts'
import { notDeleted } from '../src/lib/soft-delete.ts'
import { createPasswordLink } from '../src/modules/auth/password.service.ts'

const { values } = parseArgs({ options: { email: { type: 'string' } } })

try {
  const { email } = z.object({ email: emailSchema }).parse(values)
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), notDeleted(users)))

  if (!user) throw new Error(`There is no user with email ${email}. Add them first with npm run user:add`)

  const { url, expiresAt } = await createPasswordLink(user.id)
  console.log(`Password link for ${user.email}. It works once, until ${expiresAt.toLocaleString('en-GB')}:\n\n${url}\n`)
} catch (err) {
  console.error(err instanceof z.ZodError ? z.prettifyError(err) : err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  await pool.end()
}
