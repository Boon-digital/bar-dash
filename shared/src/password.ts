import { z } from 'zod'
import { emailSchema } from './user.ts'

// Length makes a password strong, not special characters. The maximum keeps hashing fast
export const passwordSchema = z.string().min(12, 'Use at least 12 characters').max(128, 'Use at most 128 characters')

export const passwordLoginSchema = z.object({
  email: emailSchema,
  // No length rule here: an old password that is too short should still get "incorrect", not a hint
  password: z.string().min(1, 'Password is required'),
})
export type PasswordLogin = z.infer<typeof passwordLoginSchema>

// The token from a one-time link (the part after # in /set-password#...)
export const passwordTokenSchema = z.object({ token: z.string().min(1) })

export const setPasswordSchema = passwordTokenSchema.extend({ password: passwordSchema })
export type SetPassword = z.infer<typeof setPasswordSchema>

// What an admin gets back after creating a link
export const passwordLinkSchema = z.object({ url: z.url(), expiresAt: z.iso.datetime() })
export type PasswordLink = z.infer<typeof passwordLinkSchema>

// Who a link belongs to, shown on the page where you choose your password
export const passwordLinkOwnerSchema = z.object({ email: z.string(), name: z.string() })
export type PasswordLinkOwner = z.infer<typeof passwordLinkOwnerSchema>
