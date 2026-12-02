import { Router, type RequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'
import passport from 'passport'
import { passwordLoginSchema, passwordTokenSchema, setPasswordSchema, type AuthProvider } from '@bardash/shared'
import { requireAuth } from '../../lib/auth.ts'
import { AppError } from '../../lib/errors.ts'
import { SESSION_COOKIE, logIn } from '../../lib/session.ts'
import { toUserResponse } from '../users/users.service.ts'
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
  res.json(toUserResponse(req.user!))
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
