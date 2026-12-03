import connectPgSimple from 'connect-pg-simple'
import type { Request } from 'express'
import session from 'express-session'
import { pool } from '../db/index.ts'
import { env } from './env.ts'

declare module 'express-session' {
  interface SessionData {
    userId: string
    // Only while a developer is logged in as someone else (see loadUser in lib/auth.ts). userId is then still the developer
    impersonatedUserId: string
  }
}

export const SESSION_COOKIE = 'bardash.sid'
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000

const PgStore = connectPgSimple(session)

// The browser only gets a random session id in a cookie. Who you are is stored in Postgres (table `session`),
// so logging out works immediately: we delete the row.
export const sessionMiddleware = session({
  name: SESSION_COOKIE,
  secret: env.SESSION_SECRET,
  // The table is created by a Drizzle migration, not by connect-pg-simple
  store: new PgStore({ pool, tableName: 'session' }),
  resave: false,
  saveUninitialized: false,
  // Every request extends the session, so you stay logged in as long as you use the app at least once a week
  rolling: true,
  cookie: {
    httpOnly: true,
    // Only over https (Railway). Not based on NODE_ENV: in CI the built app runs on http://localhost,
    // and a secure cookie is then silently not sent, so you are never logged in
    secure: env.APP_URL.startsWith('https://'),
    sameSite: 'lax',
    maxAge: SEVEN_DAYS,
  },
})

// Used by every way of logging in (Google, Microsoft, password).
// A new session id after logging in, so an old (possibly stolen) id is worthless (session fixation)
export function logIn(req: Request, userId: string) {
  return new Promise<void>((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err)

      req.session.userId = userId
      resolve()
    })
  })
}
