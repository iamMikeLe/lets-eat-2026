import { describe, expect, it } from 'vitest'

import { isSessionExpiredStatus } from '@/shared/auth/sessionExpired'
import { buildExpiredTestToken, buildValidTestToken } from '@/test/jwt'

const TOKEN_KEY = 'lets-eat-auth-token'

describe('isSessionExpiredStatus', () => {
  it('treats a 401 as expired', () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    expect(isSessionExpiredStatus(401)).toBe(true)
  })

  it('treats a 403 with a valid token as a real permission error', () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    expect(isSessionExpiredStatus(403)).toBe(false)
  })

  it('treats a 403 with no token or an expired one as expired', () => {
    expect(isSessionExpiredStatus(403)).toBe(true)

    window.localStorage.setItem(TOKEN_KEY, buildExpiredTestToken())
    expect(isSessionExpiredStatus(403)).toBe(true)
  })

  it('ignores other statuses', () => {
    expect(isSessionExpiredStatus(500)).toBe(false)
  })
})
