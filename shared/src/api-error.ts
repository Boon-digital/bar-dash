import { z } from 'zod'

// Every API error has this shape: { error: { code, message, details } }.
// The API builds it, the web app reads it. Both use this one schema.
// The message is for developers. People see the text that belongs to the code, in their own language
// (`errors` in web/src/locales/), so an error that needs its own text needs its own code
export const errorCodes = [
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'LOGIN_INCORRECT',
  'LINK_EXPIRED',
  'EMAIL_IN_USE',
  'EMAIL_OF_REMOVED_USER',
  'POSITION_EXISTS',
  'POSITION_WAS_REMOVED',
  'LAST_POSITION',
  'EXCEPTION_CLASH',
  'EXCEPTION_IN_PAST',
  'SHIFT_OVERLAP',
  'SHIFT_IN_PAST',
  'TOO_MANY_REQUESTS',
  'INTERNAL_ERROR',
  'SERVICE_UNAVAILABLE',
] as const

export const errorCodeSchema = z.enum(errorCodes)
export type ErrorCode = z.infer<typeof errorCodeSchema>

export const apiErrorResponseSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    details: z.unknown().optional(),
  }),
})
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>
