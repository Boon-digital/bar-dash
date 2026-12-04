import path from 'node:path'
import express from 'express'
import helmet from 'helmet'
import passport from 'passport'
import { pinoHttp } from 'pino-http'
import { loadUser } from './lib/auth.ts'
import { env } from './lib/env.ts'
import { errorHandler, notFoundHandler } from './lib/errors.ts'
import { logger } from './lib/logger.ts'
import { sessionMiddleware } from './lib/session.ts'
import { configurePassport } from './modules/auth/auth.passport.ts'
import { authRoutes } from './modules/auth/auth.routes.ts'
import { availabilityRoutes } from './modules/availability/availability.routes.ts'
import { companyRoutes } from './modules/company/company.routes.ts'
import { healthRoutes } from './modules/health/health.routes.ts'
import { openingHoursRoutes } from './modules/opening-hours/opening-hours.routes.ts'
import { positionsRoutes } from './modules/positions/positions.routes.ts'
import { shiftsRoutes } from './modules/shifts/shifts.routes.ts'
import { usersRoutes } from './modules/users/users.routes.ts'

export function createApp() {
  const app = express()

  // On Railway a proxy sits in front of the app. Trust it, so secure cookies work
  if (env.NODE_ENV === 'production') app.set('trust proxy', 1)

  // HELPERS MIDDLEWARE
  // Express default - Security headers on every response, e.g. no inline scripts (CSP) and no showing us in an iframe
  app.use(helmet())
  // Does all the logging, settings are in lib logger
  app.use(pinoHttp({ logger }))
  app.use(express.json())
  // Before the session: Railway calls the health check often and it needs no login ensure proper transition
  app.use('/api/health', healthRoutes)
  //passport library to log in trough microsoft or google
  configurePassport()
  app.use('/api', sessionMiddleware, passport.initialize(), loadUser)

  // ROUTES
  app.use('/api/auth', authRoutes)
  app.use('/api/availability', availabilityRoutes)
  app.use('/api/company', companyRoutes)
  app.use('/api/opening-hours', openingHoursRoutes)
  app.use('/api/positions', positionsRoutes)
  app.use('/api/shifts', shiftsRoutes)
  app.use('/api/users', usersRoutes)
  app.use('/api', notFoundHandler)

  if (env.NODE_ENV === 'production') {
    // One service for everything: Express also serves the built web app (same origin, so no CORS)
    const webDist = path.resolve(import.meta.dirname, '../../web/dist')
    app.use(express.static(webDist))
    // Every other URL gets index.html, so the router in the browser can show the right page
    app.get('/{*path}', (_req, res) => res.sendFile(path.join(webDist, 'index.html')))
  }

  // ERROR HANDLING
  app.use(errorHandler)

  return app
}
