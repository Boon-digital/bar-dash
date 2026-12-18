import { z } from 'zod'
import { emailSchema } from './user.ts'

// Length makes a password strong. The maximum keeps hashing fast
export const passwordSchema = z.string().min(12).max(128)

export const passwordLoginSchema = z.object({
  email: emailSchema,
  // No length rule: an old short password should still get "incorrect"
  password: z.string().min(1),
})
export type PasswordLogin = z.infer<typeof passwordLoginSchema>

export const passwordTokenSchema = z.object({ token: z.string().min(1) })

export const setPasswordSchema = passwordTokenSchema.extend({ password: passwordSchema })
export type SetPassword = z.infer<typeof setPasswordSchema>

export const passwordLinkSchema = z.object({ url: z.url(), expiresAt: z.iso.datetime() })
export type PasswordLink = z.infer<typeof passwordLinkSchema>

export const passwordLinkOwnerSchema = z.object({ email: z.string(), name: z.string() })
export type PasswordLinkOwner = z.infer<typeof passwordLinkOwnerSchema>
