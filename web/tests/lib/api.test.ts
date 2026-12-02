import { describe, expect, it, vi } from 'vitest'
import { ApiError, apiFetch } from '@/lib/api'

function mockFetch(status: number, body: unknown) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body, { status })))
}

describe('apiFetch', () => {
  it('returns the JSON body when the request succeeds', async () => {
    mockFetch(200, { ok: true })

    await expect(apiFetch('/api/health')).resolves.toEqual({ ok: true })
  })

  it('throws an ApiError with the code from the API', async () => {
    mockFetch(404, { error: { code: 'NOT_FOUND', message: 'Contact not found' } })

    const error = await apiFetch('/api/contacts/123').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND', message: 'Contact not found' })
  })

  it('throws NETWORK_ERROR when there is no answer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(apiFetch('/api/health')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' })
  })

  it('throws UNKNOWN_ERROR when the response is not in our error format', async () => {
    mockFetch(502, '<html>Bad gateway</html>')

    await expect(apiFetch('/api/health')).rejects.toMatchObject({ status: 502, code: 'UNKNOWN_ERROR' })
  })
})
