import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  clearAuthTokenIfExpired,
  AuthStorageUnavailableError,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
  isAuthTokenExpired,
} from '@/shared/auth/token'
import {
  buildExpiredTestToken,
  buildTestToken,
  buildValidTestToken,
} from '@/test/jwt'

const TOKEN_KEY = 'lets-eat-auth-token'

describe('isAuthTokenExpired', () => {
  it('is false for a token that expires in the future', () => {
    expect(isAuthTokenExpired(buildValidTestToken())).toBe(false)
  })

  it('is true for a token whose expiry has passed', () => {
    expect(isAuthTokenExpired(buildExpiredTestToken())).toBe(true)
  })

  it('treats a token about to expire (inside the 30 second margin) as expired', () => {
    const inTenSeconds = Math.floor(Date.now() / 1000) + 10
    expect(isAuthTokenExpired(buildTestToken(inTenSeconds))).toBe(true)
  })

  it.each(['garbage', 'a.b.c', 'a..c', ''])(
    'treats the malformed token %j as expired',
    (token) => {
      expect(isAuthTokenExpired(token)).toBe(true)
    },
  )

  it('treats a token without an expiry as expired', () => {
    const payload = btoa(JSON.stringify({ id: 1 }))
    expect(isAuthTokenExpired(`h.${payload}.s`)).toBe(true)
  })
})

describe('stored token', () => {
  it('getAuthToken returns a valid token and null for an expired or malformed one', () => {
    const token = buildValidTestToken()
    window.localStorage.setItem(TOKEN_KEY, token)
    expect(getAuthToken()).toBe(token)

    window.localStorage.setItem(TOKEN_KEY, buildExpiredTestToken())
    expect(getAuthToken()).toBeNull()

    window.localStorage.setItem(TOKEN_KEY, 'garbage')
    expect(getAuthToken()).toBeNull()
  })

  it('clearAuthTokenIfExpired removes an expired token and keeps a valid one', () => {
    const token = buildValidTestToken()
    window.localStorage.setItem(TOKEN_KEY, token)
    clearAuthTokenIfExpired()
    expect(window.localStorage.getItem(TOKEN_KEY)).toBe(token)

    window.localStorage.setItem(TOKEN_KEY, buildExpiredTestToken())
    clearAuthTokenIfExpired()
    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull()
  })
})

describe('when the browser blocks storage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  function blockStorage() {
    for (const method of ['getItem', 'setItem', 'removeItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new DOMException('blocked', 'SecurityError')
      })
    }
  }

  it('getAuthToken returns null', () => {
    blockStorage()

    expect(getAuthToken()).toBeNull()
  })

  it('clearAuthToken does not throw', () => {
    blockStorage()

    expect(() => clearAuthToken()).not.toThrow()
  })

  it('setAuthToken throws a storage error so login can report it', () => {
    blockStorage()

    expect(() => setAuthToken(buildValidTestToken())).toThrow(
      AuthStorageUnavailableError,
    )
  })
})
