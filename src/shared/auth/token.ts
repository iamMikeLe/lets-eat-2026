const AUTH_TOKEN_KEY = 'lets-eat-auth-token'
export const AUTH_CHANGED_EVENT = 'lets-eat-auth-changed'

// A token this close to its expiry counts as expired, so a request never starts with a dying token.
const EXPIRY_MARGIN_MS = 30_000

export class AuthStorageUnavailableError extends Error {
  constructor() {
    super('The browser is blocking storage, so the login cannot be kept.')
    this.name = 'AuthStorageUnavailableError'
  }
}

function dispatchAuthChangedEvent(): void {
  if (typeof window === 'undefined') {
    return
  }

  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT))
}

// Reads the `exp` claim (seconds since epoch) of a JWT. For UX only: the server still decides.
function readTokenExpiryMs(token: string): number | null {
  const payloadPart = token.split('.')[1]
  if (!payloadPart) {
    return null
  }

  try {
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
    const payload: unknown = JSON.parse(atob(base64))
    if (
      typeof payload === 'object' &&
      payload !== null &&
      'exp' in payload &&
      typeof payload.exp === 'number'
    ) {
      return payload.exp * 1000
    }
  } catch {
    return null
  }

  return null
}

// A malformed token, or one without an expiry, counts as expired.
export function isAuthTokenExpired(token: string): boolean {
  const expiryMs = readTokenExpiryMs(token)
  return expiryMs === null || expiryMs - EXPIRY_MARGIN_MS <= Date.now()
}

function readStoredToken(): string | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY)
  } catch {
    // Storage is blocked: nobody is logged in.
    return null
  }
}

export function getAuthToken(): string | null {
  const token = readStoredToken()
  return token && !isAuthTokenExpired(token) ? token : null
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token)
  } catch {
    throw new AuthStorageUnavailableError()
  }
  dispatchAuthChangedEvent()
}

export function clearAuthToken(): void {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
  } catch {
    // Storage is blocked: there is nothing stored to remove.
  }
  dispatchAuthChangedEvent()
}

export function clearAuthTokenIfExpired(): void {
  const token = readStoredToken()

  if (token !== null && isAuthTokenExpired(token)) {
    clearAuthToken()
  }
}
