import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'
import type { ApiErrorResponse, ErrorCode } from '@bardash/shared'
import { logger } from './logger.ts'

const statusByCode: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  LOGIN_INCORRECT: 401,
  LINK_EXPIRED: 404,
  EMAIL_IN_USE: 409,
  EMAIL_OF_REMOVED_USER: 409,
  POSITION_EXISTS: 409,
  POSITION_WAS_REMOVED: 409,
  LAST_POSITION: 409,
  EXCEPTION_CLASH: 409,
  EXCEPTION_IN_PAST: 400,
  SHIFT_OVERLAP: 409,
  SHIFT_IN_PAST: 400,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
}

// Throw this anywhere in a service, e.g. `throw new AppError('NOT_FOUND', 'User not found')`.
// The error handler below turns it into the right HTTP response.
export class AppError extends Error {
  readonly code: ErrorCode
  readonly details?: unknown

  constructor(code: ErrorCode, message: string, details?: unknown, options?: ErrorOptions) {
    super(message, options)
    this.code = code
    this.details = details
  }

  get status(): number {
    return statusByCode[this.code]
  }
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError('NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`))
}

// Express recognises an error handler by its four parameters, so `_next` has to stay
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const appError = toAppError(err)

  if (appError.status >= 500) {
    logger.error({ err, method: req.method, url: req.originalUrl }, appError.message)
  }

  const body: ApiErrorResponse = {
    error: { code: appError.code, message: appError.message, details: appError.details },
  }
  res.status(appError.status).json(body)
}

function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err

  if (err instanceof ZodError) return new AppError('VALIDATION_ERROR', 'Invalid input', err.issues)

  if (isJsonParseError(err)) return new AppError('VALIDATION_ERROR', 'Request body is not valid JSON')

  // Two people adding the same thing at the same moment: the unique index in the database stops the second one
  if (isUniqueViolation(err)) return new AppError('CONFLICT', 'This already exists', undefined, { cause: err })

  // Never send the real message to the browser: it can contain internal details
  return new AppError('INTERNAL_ERROR', 'Something went wrong', undefined, { cause: err })
}

// Drizzle wraps the database error: the Postgres error code is in `cause` (23505 = unique_violation).
function isUniqueViolation(err: unknown): boolean {
  if (!(err instanceof Error) || typeof err.cause !== 'object' || err.cause === null) return false

  return (err.cause as { code?: unknown }).code === '23505'
}

function isJsonParseError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'type' in err && err.type === 'entity.parse.failed'
}
