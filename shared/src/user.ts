import { createInsertSchema, createSelectSchema } from 'drizzle-orm/zod'
import { z } from 'zod'
import { authProviderEnum, languageEnum, userRoleEnum, users } from './db/users.ts'

export const userRoles = userRoleEnum.enumValues
export const userRoleSchema = z.enum(userRoles)
export type UserRole = z.infer<typeof userRoleSchema>

export const authProviders = authProviderEnum.enumValues
export const authProviderSchema = z.enum(authProviders)
export type AuthProvider = z.infer<typeof authProviderSchema>

export const languages = languageEnum.enumValues
export const languageSchema = z.enum(languages)
export type Language = z.infer<typeof languageSchema>

// Stored in lowercase
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email())

export const userSchema = createSelectSchema(users, { createdAt: z.iso.datetime() })
  .pick({ id: true, email: true, name: true, role: true, lastProvider: true, language: true, createdAt: true })
  .extend({ hasPassword: z.boolean() })
export type User = z.infer<typeof userSchema>

// impersonating: a developer logged in as this user
export const currentUserSchema = userSchema.extend({ impersonating: z.boolean() })
export type CurrentUser = z.infer<typeof currentUserSchema>

export const updateMeSchema = z.object({ language: languageSchema })
export type UpdateMe = z.infer<typeof updateMeSchema>

export const impersonateSchema = z.object({ userId: z.uuid() })
export type Impersonate = z.infer<typeof impersonateSchema>

// No error texts here: the web app has them per language.
// A zod schema as second argument replaces the one drizzle-zod makes
export const inviteUserSchema = createInsertSchema(users, {
  email: emailSchema,
  name: z.string().trim().min(1),
  role: userRoleSchema,
}).pick({ email: true, name: true, role: true })
export type InviteUser = z.infer<typeof inviteUserSchema>

export const updateUserSchema = inviteUserSchema.partial()
export type UpdateUser = z.infer<typeof updateUserSchema>
