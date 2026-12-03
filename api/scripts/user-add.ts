// Invites a user from the command line. Needed once, for the very first developer:
//   npm run user:add -- --email ruben@example.com --name "Ruben" --role developer
import { parseArgs } from 'node:util'
import { z } from 'zod'
import { inviteUserSchema } from '@bardash/shared'
import { pool } from '../src/db/index.ts'
import { inviteUser } from '../src/modules/users/users.service.ts'

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    name: { type: 'string' },
    role: { type: 'string', default: 'user' },
  },
})

try {
  const user = await inviteUser(inviteUserSchema.parse(values))
  console.log(`Invited ${user.email} as ${user.role}`)
} catch (err) {
  console.error(err instanceof z.ZodError ? z.prettifyError(err) : err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  await pool.end()
}
