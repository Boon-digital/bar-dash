import { apiErrorResponseSchema, type ErrorCode } from '@bardash/shared'
import { i18n } from './i18n'

// UNKNOWN_ERROR: an answer that is not from our API. NETWORK_ERROR: no answer at all, e.g. no internet
type ClientErrorCode = ErrorCode | 'UNKNOWN_ERROR' | 'NETWORK_ERROR'

// Thrown by apiFetch, with the code from the API (e.g. NOT_FOUND or EMAIL_IN_USE), so screens can react to it.
// The message is for developers. Show people errorMessage(error) instead, below
export class ApiError extends Error {
  readonly status: number
  readonly code: ClientErrorCode
  readonly details?: unknown

  constructor(status: number, code: ClientErrorCode, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

// What went wrong, in the language of the user: the text that belongs to the code (`errors` in src/locales/)
export function errorMessage(error: unknown) {
  return i18n.t(`errors.${error instanceof ApiError ? error.code : 'UNKNOWN_ERROR'}`)
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)

  if (init?.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

  // We talk to the API only sending the url and a cookie with the session url for validation (and basic headers and type)
  const res = await fetch(path, { ...init, headers }).catch(() => {
    throw new ApiError(0, 'NETWORK_ERROR', 'The server did not answer')
  })

  if (res.ok) {
    return (res.status === 204 ? undefined : await res.json()) as T
  }

  throw toApiError(res.status, await res.json().catch(() => null))
}

// Errors from our API always have the shape { error: { code, message, details } }
function toApiError(status: number, body: unknown) {
  const parsed = apiErrorResponseSchema.safeParse(body)

  if (parsed.success) {
    const { code, message, details } = parsed.data.error

    return new ApiError(status, code, message, details)
  }

  return new ApiError(status, 'UNKNOWN_ERROR', `Request failed with status ${status}`)
}
