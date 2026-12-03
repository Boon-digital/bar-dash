import type { DbUser } from '../db/index.ts'

// Both are set by `loadUser` in lib/auth.ts, and are the same person unless a developer is logged in as someone else:
// - `req.user`: whose rights and data you get. Use this one for almost everything
// - `req.realUser`: who is really behind the screen. Use this one to save who did something (created_by)
declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface User extends DbUser {}

    interface Request {
      realUser?: DbUser
    }
  }
}
