import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { Strategy as MicrosoftStrategy } from 'passport-microsoft'
import { env } from '../../lib/env.ts'
import { findInvitedUser } from './auth.service.ts'

// Passport only talks to Google/Microsoft. The session is ours
export function configurePassport() {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL: `${env.APP_URL}/api/auth/google/callback`,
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
        // Not `mail`: a tenant admin can set it to anything. userPrincipalName is verified by Microsoft
        findInvitedUser(profile.userPrincipalName, 'microsoft').then((user) => done(null, user ?? false), done)
      },
    ),
  )
}
