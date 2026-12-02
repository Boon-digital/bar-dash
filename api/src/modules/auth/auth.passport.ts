import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { Strategy as MicrosoftStrategy } from 'passport-microsoft'
import { env } from '../../lib/env.ts'
import { findInvitedUser } from './auth.service.ts'

// Passport only does the "talk to Google/Microsoft" part. The session is ours (see auth.routes.ts).
export function configurePassport() {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL: `${env.APP_URL}/api/auth/google/callback`,
        // `state` protects against someone else finishing a login in your browser (CSRF)
        state: true,
      },
      (_accessToken, _refreshToken, profile, done) => {
        const email = profile.emails?.find((e) => e.verified)?.value
        findInvitedUser(email, 'google').then((user) => done(null, user ?? false), done)
      },
    ),
  )

  passport.use(
    new MicrosoftStrategy(
      {
        clientID: env.MICROSOFT_CLIENT_ID,
        clientSecret: env.MICROSOFT_CLIENT_SECRET,
        callbackURL: `${env.APP_URL}/api/auth/microsoft/callback`,
        tenant: env.MICROSOFT_TENANT_ID,
        scope: ['user.read'],
        state: true,
      },
      (_accessToken, _refreshToken, profile, done) => {
        // Not `mail`: in any Microsoft tenant an admin can fill that in freely, so someone could pretend to be
        // a colleague. A userPrincipalName on your own domain has to be verified by Microsoft first.
        findInvitedUser(profile.userPrincipalName, 'microsoft').then((user) => done(null, user ?? false), done)
      },
    ),
  )
}
