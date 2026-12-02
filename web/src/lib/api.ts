import { apiErrorResponseSchema, type ErrorCode } from '@bardash/shared'

// Thrown by apiFetch, with the code from the API (e.g. NOT_FOUND or CONFLICT), so screens can react to it
export class ApiError extends Error {
  readonly status: number
  readonly code: ErrorCode | 'UNKNOWN_ERROR'
  readonly details?: unknown

  constructor(status: number, code: ErrorCode | 'UNKNOWN_ERROR', message: string, details?: unknown) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)

  if (init?.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

  // We talk to the API only sending the url and a cookie with the session url for validation (and basic headers and type)
  const res = await fetch(path, { ...init, headers })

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
