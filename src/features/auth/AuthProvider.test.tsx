import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'

import { AuthProvider } from '@/features/auth/AuthProvider'
import { useAuth } from '@/features/auth/useAuth'
import { clearAuthToken } from '@/shared/auth/token'
import { buildValidTestToken } from '@/test/jwt'

const DRAFT_KEY = 'lets-eat-draft:/recipes/new'
const TOKEN_KEY = 'lets-eat-auth-token'

function renderAuth() {
  return renderHook(() => useAuth(), {
    wrapper: ({ children }: PropsWithChildren) => (
      <AuthProvider>{children}</AuthProvider>
    ),
  })
}

describe('AuthProvider logout', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
  })

  it('removes saved form drafts', () => {
    window.sessionStorage.setItem(DRAFT_KEY, '{"values":{},"hadPhoto":false}')
    const { result } = renderAuth()

    act(() => result.current.logout())

    expect(window.sessionStorage.getItem(DRAFT_KEY)).toBeNull()
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('keeps drafts when the token is removed without logging out', () => {
    window.sessionStorage.setItem(DRAFT_KEY, '{"values":{},"hadPhoto":false}')
    renderAuth()

    act(() => clearAuthToken())

    expect(window.sessionStorage.getItem(DRAFT_KEY)).not.toBeNull()
  })
})
