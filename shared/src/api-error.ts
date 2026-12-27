import { z } from 'zod'

// Shape of every API error. The message is for developers: people see the text of the code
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
  'SHIFT_IN_PAST',
  'EMAIL_NOT_SENT',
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
