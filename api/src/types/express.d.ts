import type { DbUser } from '../modules/users/users.service.ts'

// `req.user`: whose rights and data you get. Use this for almost everything
// `req.realUser`: who is really there. Differs while impersonating
declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface User extends DbUser {}

    interface Request {
      realUser?: DbUser
    }
  }
}
