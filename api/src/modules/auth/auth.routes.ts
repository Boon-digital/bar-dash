import { Router, type RequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'
import passport from 'passport'
import {
  canImpersonate,
  impersonateSchema,
  passwordLoginSchema,
  passwordTokenSchema,
  setPasswordSchema,
  updateMeSchema,
  type AuthProvider,
  type CurrentUser,
} from '@bardash/shared'
import { requireAuth, requirePermission } from '../../lib/auth.ts'
import { AppError } from '../../lib/errors.ts'
import { logger } from '../../lib/logger.ts'
import { SESSION_COOKIE, logIn } from '../../lib/session.ts'
import { getActiveUser, toUserResponse, updateMe } from '../users/users.service.ts'
import { findLinkOwner, loginWithPassword, setPasswordWithLink } from './password.service.ts'

export const authRoutes = Router()

authRoutes.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], prompt: 'select_account' }))
authRoutes.get('/microsoft', passport.authenticate('microsoft', { prompt: 'select_account' }))

authRoutes.get('/google/callback', finishLogin('google'))
authRoutes.get('/microsoft/callback', finishLogin('microsoft'))

// Counts in memory: only works with one server
const passwordLoginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  handler: (_req, _res, next) =>
    next(new AppError('TOO_MANY_REQUESTS', 'Too many failed attempts. Please try again in 15 minutes')),
})

authRoutes.post('/password/login', passwordLoginLimit, async (req, res) => {
  const { email, password } = passwordLoginSchema.parse(req.body)
  const user = await loginWithPassword(email, password)
  await logIn(req, user.id)
  res.json(toUserResponse(user))
})

authRoutes.post('/password/check-link', async (req, res) => {
  const { token } = passwordTokenSchema.parse(req.body)
  const user = await findLinkOwner(token)
  res.json({ email: user.email, name: user.name })
})

authRoutes.post('/password/set', async (req, res) => {
  const { token, password } = setPasswordSchema.parse(req.body)
  const user = await setPasswordWithLink(token, password)
  await logIn(req, user.id)
  res.json(toUserResponse(user))
})

authRoutes.get('/me', requireAuth, (req, res) => {
  const me: CurrentUser = { ...toUserResponse(req.user!), impersonating: req.user!.id !== req.realUser!.id }
  res.json(me)
})

authRoutes.patch('/me', requireAuth, async (req, res) => {
  const user = await updateMe(req.user!.id, updateMeSchema.parse(req.body))
  res.json(toUserResponse(user))
})

authRoutes.post('/impersonate', requirePermission('impersonate'), async (req, res) => {
  const { userId } = impersonateSchema.parse(req.body)
  const user = await getActiveUser(userId)

  if (!canImpersonate(req.user!.role, user.role)) {
    throw new AppError('FORBIDDEN', 'You cannot log in as another developer')
  }

  req.session.impersonatedUserId = user.id
  logger.info({ userId: req.user!.id, impersonatedUserId: user.id }, `${req.user!.name} logged in as ${user.name}`)
  res.status(204).end()
})

// No permission check: you have the other person's rights now
authRoutes.delete('/impersonate', requireAuth, (req, res) => {
  if (req.session.impersonatedUserId) {
    logger.info(
      { userId: req.realUser!.id, impersonatedUserId: req.user!.id },
      `${req.realUser!.name} stopped being logged in as ${req.user!.name}`,
    )
    delete req.session.impersonatedUserId
  }

  res.status(204).end()
})

authRoutes.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err)

    res.clearCookie(SESSION_COOKIE).status(204).end()
  })
})

function finishLogin(provider: AuthProvider): RequestHandler {
  return (req, res, next) => {
    passport.authenticate(provider, { session: false }, (err: unknown, user: Express.User | false) => {
      if (err) return next(err)

      if (!user) {
        // ?error= from the provider: login failed. Otherwise: not invited
        return res.redirect(req.query.error ? '/login?error=failed' : '/login?error=no-access')
      }

      logIn(req, user.id).then(() => res.redirect('/'), next)
    })(req, res, next)
  }
}
