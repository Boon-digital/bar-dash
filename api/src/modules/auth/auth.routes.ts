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

// Step 1: the login button links here, and we send the browser on to Google or Microsoft
authRoutes.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], prompt: 'select_account' }))
authRoutes.get('/microsoft', passport.authenticate('microsoft', { prompt: 'select_account' }))

// Step 2: Google or Microsoft sends the browser back here
authRoutes.get('/google/callback', finishLogin('google'))
authRoutes.get('/microsoft/callback', finishLogin('microsoft'))

// At most 10 failed attempts per 15 minutes per IP address, so nobody can try thousands of passwords.
// The count lives in memory: fine for one server. With more servers it needs a shared store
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

// The "choose your password" page asks who the link is for, and shows the email
authRoutes.post('/password/check-link', async (req, res) => {
  const { token } = passwordTokenSchema.parse(req.body)
  const user = await findLinkOwner(token)
  res.json({ email: user.email, name: user.name })
})

authRoutes.post('/password/set', async (req, res) => {
  const { token, password } = setPasswordSchema.parse(req.body)
  const user = await setPasswordWithLink(token, password)
  // Choosing a password logs you in straight away
  await logIn(req, user.id)
  res.json(toUserResponse(user))
})

authRoutes.get('/me', requireAuth, (req, res) => {
  const me: CurrentUser = { ...toUserResponse(req.user!), impersonating: req.user!.id !== req.realUser!.id }
  res.json(me)
})

// Everyone may change their own settings, so this needs no permission
authRoutes.patch('/me', requireAuth, async (req, res) => {
  const user = await updateMe(req.user!.id, updateMeSchema.parse(req.body))
  res.json(toUserResponse(user))
})

// Log in as someone else. We only add who to the session, so the developer can go back without logging in again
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

// Back to yourself. No permission needed: at this moment you only have the rights of the other person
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
        // `?error=` from Google/Microsoft means the login itself failed (e.g. cancelled). Otherwise: not invited
        return res.redirect(req.query.error ? '/login?error=failed' : '/login?error=no-access')
      }

      logIn(req, user.id).then(() => res.redirect('/'), next)
    })(req, res, next)
  }
}
