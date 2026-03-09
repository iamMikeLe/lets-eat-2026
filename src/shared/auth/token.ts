const AUTH_TOKEN_KEY = 'lets-eat-auth-token'
export const AUTH_CHANGED_EVENT = 'lets-eat-auth-changed'

function dispatchAuthChangedEvent(): void {
  if (typeof window === 'undefined') {
    return
  }

  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT))
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') {
    return null
  }

  return window.localStorage.getItem(AUTH_TOKEN_KEY)
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(AUTH_TOKEN_KEY, token)
  dispatchAuthChangedEvent()
}

export function clearAuthToken(): void {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(AUTH_TOKEN_KEY)
  dispatchAuthChangedEvent()
}
