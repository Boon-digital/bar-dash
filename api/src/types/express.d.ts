import type { DbUser } from '../db/index.ts'

// `req.user` is the logged-in user from the database (set by `loadUser` in lib/auth.ts)
declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface User extends DbUser {}
  }
}
