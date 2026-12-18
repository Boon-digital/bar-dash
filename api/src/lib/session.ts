import connectPgSimple from 'connect-pg-simple'
import type { Request } from 'express'
import session from 'express-session'
import { pool } from '../db/index.ts'
import { env } from './env.ts'

declare module 'express-session' {
  interface SessionData {
    userId: string
    // Only while impersonating. userId stays the developer
    impersonatedUserId: string
  }
}

export const SESSION_COOKIE = 'bardash.sid'
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000

const PgStore = connectPgSimple(session)

export const sessionMiddleware = session({
  name: SESSION_COOKIE,
  secret: env.SESSION_SECRET,
  // The table is created by a Drizzle migration, not by connect-pg-simple
  store: new PgStore({ pool, tableName: 'session' }),
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    // Based on the URL, not NODE_ENV: CI runs the built app on http
    secure: env.APP_URL.startsWith('https://'),
    sameSite: 'lax',
    maxAge: SEVEN_DAYS,
  },
})

// New session id after login, against session fixation
export function logIn(req: Request, userId: string) {
  return new Promise<void>((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err)

      req.session.userId = userId
      resolve()
    })
  })
}
