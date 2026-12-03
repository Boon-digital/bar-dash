import { createInsertSchema, createSelectSchema } from 'drizzle-orm/zod'
import { z } from 'zod'
import { authProviderEnum, languageEnum, userRoleEnum, users } from './db/users.ts'

// The values come from the enums in the database tables (db/users.ts), so they are only defined once
export const userRoles = userRoleEnum.enumValues
export const userRoleSchema = z.enum(userRoles)
export type UserRole = z.infer<typeof userRoleSchema>

export const authProviders = authProviderEnum.enumValues
export const authProviderSchema = z.enum(authProviders)
export type AuthProvider = z.infer<typeof authProviderSchema>

export const languages = languageEnum.enumValues
export const languageSchema = z.enum(languages)
export type Language = z.infer<typeof languageSchema>

// Emails are stored in lowercase, so "Ruben@BarDash.test" and "ruben@bardash.test" are the same person
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email())

// A user as the API sends it to the browser. The fields come from the users table; never the password hash,
// only whether there is one. Dates go over the API as text
export const userSchema = createSelectSchema(users, { createdAt: z.iso.datetime() })
  .pick({ id: true, email: true, name: true, role: true, lastProvider: true, language: true, createdAt: true })
  .extend({ hasPassword: z.boolean() })
export type User = z.infer<typeof userSchema>

// The answer to "who am I?". impersonating: a developer who is logged in as this user for now
export const currentUserSchema = userSchema.extend({ impersonating: z.boolean() })
export type CurrentUser = z.infer<typeof currentUserSchema>

// What you can change about yourself, in Settings
export const updateMeSchema = z.object({ language: languageSchema })
export type UpdateMe = z.infer<typeof updateMeSchema>

export const impersonateSchema = z.object({ userId: z.uuid() })
export type Impersonate = z.infer<typeof impersonateSchema>

// No error texts in the schemas: the web app has those in every language (web/src/lib/i18n.ts).
// A zod schema in the second argument replaces the one drizzle-zod makes from the column
export const inviteUserSchema = createInsertSchema(users, {
  email: emailSchema,
  name: z.string().trim().min(1),
  role: userRoleSchema,
}).pick({ email: true, name: true, role: true })
export type InviteUser = z.infer<typeof inviteUserSchema>

export const updateUserSchema = inviteUserSchema.partial()
export type UpdateUser = z.infer<typeof updateUserSchema>
