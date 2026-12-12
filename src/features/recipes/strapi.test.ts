import { beforeEach, describe, expect, it } from 'vitest'

import {
  buildAuthHeaders,
  buildSingleEntryFallbackQuery,
  handleProtectedAuthFailure,
  parseJsonResponse,
  parseProtectedJsonResponse,
} from './strapi'
import { SessionExpiredError } from '@/shared/auth/sessionExpired'
import { setAuthToken } from '@/shared/auth/token'
import { buildValidTestToken } from '@/test/jwt'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status })
}

describe('recipes strapi helpers', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('returns the parsed body of a successful response', async () => {
    await expect(
      parseJsonResponse(jsonResponse({ data: [1] })),
    ).resolves.toEqual({ data: [1] })
  })

  it('throws the Strapi error, or the status when there is none', async () => {
    await expect(
      parseJsonResponse(jsonResponse({ error: { message: 'Nope' } }, 400)),
    ).rejects.toThrow('"message":"Nope"')
    await expect(parseJsonResponse(jsonResponse({}, 500))).rejects.toThrow(
      'Request failed with status 500',
    )
  })

  it('throws SessionExpiredError on 401', async () => {
    await expect(
      parseProtectedJsonResponse(jsonResponse({}, 401)),
    ).rejects.toBeInstanceOf(SessionExpiredError)
  })

  it('treats 403 as an expiry only when nobody is logged in', () => {
    expect(() => handleProtectedAuthFailure(403)).toThrow(SessionExpiredError)

    setAuthToken(buildValidTestToken())
    expect(() => handleProtectedAuthFailure(403)).not.toThrow()
  })

  it('keeps a real permission error as a plain error when logged in', async () => {
    setAuthToken(buildValidTestToken())

    const failure = parseProtectedJsonResponse(
      jsonResponse({ error: { message: 'Forbidden' } }, 403),
    )

    await expect(failure).rejects.toThrow('Forbidden')
    await expect(failure).rejects.not.toBeInstanceOf(SessionExpiredError)
  })

  it('builds the id-or-documentId lookup used after a 404', () => {
    const query = new URLSearchParams(buildSingleEntryFallbackQuery('abc123'))

    expect(query.get('filters[$or][0][id][$eq]')).toBe('abc123')
    expect(query.get('filters[$or][1][documentId][$eq]')).toBe('abc123')
    expect(query.get('pagination[pageSize]')).toBe('1')
  })

  it('adds the bearer token only when logged in', () => {
    expect(buildAuthHeaders()).toEqual({ 'Content-Type': 'application/json' })

    const token = buildValidTestToken()
    setAuthToken(token)

    expect(buildAuthHeaders(false)).toEqual({
      Authorization: `Bearer ${token}`,
    })
  })
})
