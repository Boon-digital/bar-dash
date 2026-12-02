// passport-microsoft ships without types. This describes the small part we use.
declare module 'passport-microsoft' {
  import { Strategy as PassportStrategy } from 'passport'

  export interface MicrosoftProfile {
    id: string
    displayName: string
    userPrincipalName?: string
    emails: { type: string; value: string }[]
  }

  export interface MicrosoftStrategyOptions {
    clientID: string
    clientSecret: string
    callbackURL: string
    tenant?: string
    scope?: string[]
    state?: boolean
  }

  export class Strategy extends PassportStrategy {
    constructor(
      options: MicrosoftStrategyOptions,
      verify: (
        accessToken: string,
        refreshToken: string,
        profile: MicrosoftProfile,
        done: (error: unknown, user?: Express.User | false) => void,
      ) => void,
    )
  }
}
