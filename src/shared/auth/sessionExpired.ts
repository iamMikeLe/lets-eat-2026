import { getAuthToken } from '@/shared/auth/token'

export class SessionExpiredError extends Error {
  constructor() {
    super('Your session expired. Please log in again.')
    this.name = 'SessionExpiredError'
  }
}

// 401 means the login is no longer accepted. A 403 without a usable token means the same;
// a 403 with a valid token is a real permission error and is not treated as an expiry.
export function isSessionExpiredStatus(status: number): boolean {
  return status === 401 || (status === 403 && getAuthToken() === null)
}
