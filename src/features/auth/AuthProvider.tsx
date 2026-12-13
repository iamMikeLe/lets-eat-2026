import {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { loginWithStrapi } from '@/features/auth/api'
import { AuthContext, type AuthContextValue } from '@/features/auth/context'
import {
  AUTH_CHANGED_EVENT,
  clearAuthToken,
  clearAuthTokenIfExpired,
  getAuthToken,
  setAuthToken,
} from '@/shared/auth/token'
import { clearAllDrafts } from '@/shared/forms/useFormDraft'

const EXPIRY_CHECK_INTERVAL_MS = 30_000

export function AuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(() => getAuthToken())

  useEffect(() => {
    const syncAuthToken = () => {
      setToken(getAuthToken())
    }

    window.addEventListener(AUTH_CHANGED_EVENT, syncAuthToken)
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, syncAuthToken)
    }
  }, [])

  // Drops an expired token on start and when it expires while the app is open.
  useEffect(() => {
    clearAuthTokenIfExpired()
    const intervalId = window.setInterval(
      clearAuthTokenIfExpired,
      EXPIRY_CHECK_INTERVAL_MS,
    )
    return () => {
      window.clearInterval(intervalId)
    }
  }, [])

  const login = useCallback(async (identifier: string, password: string) => {
    const jwt = await loginWithStrapi(identifier, password)
    setAuthToken(jwt)
    setToken(jwt)
  }, [])

  const logout = useCallback(() => {
    clearAuthToken()
    clearAllDrafts()
    setToken(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [login, logout, token],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
