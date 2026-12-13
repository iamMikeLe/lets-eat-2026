import {
  SessionExpiredError,
  isSessionExpiredStatus,
} from '@/shared/auth/sessionExpired'
import { getAuthToken } from '@/shared/auth/token'

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export async function parseJsonResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    // A proxy can answer with HTML; the status is then the only useful message.
    const errorJson: unknown = await response.json().catch(() => null)
    const errorMessage =
      isObject(errorJson) && typeof errorJson.error === 'object'
        ? JSON.stringify(errorJson.error)
        : `Request failed with status ${response.status}`

    throw new Error(errorMessage)
  }

  return (await response.json()) as T
}

// Throws when the login is no longer accepted, so the form can keep its values and go to login.
export function handleProtectedAuthFailure(status: number): void {
  if (isSessionExpiredStatus(status)) {
    throw new SessionExpiredError()
  }
}

export async function parseProtectedJsonResponse<T>(
  response: Response,
): Promise<T> {
  if (!response.ok) {
    handleProtectedAuthFailure(response.status)
  }

  return parseJsonResponse<T>(response)
}

export function buildAuthHeaders(includeJsonContentType = true): HeadersInit {
  const token = getAuthToken()

  return {
    ...(includeJsonContentType ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

export function buildSingleEntryFallbackQuery(
  identifier: string,
  extraParams: Record<string, string> = {},
): string {
  const fallbackQuery = new URLSearchParams()
  fallbackQuery.set('filters[$or][0][id][$eq]', identifier)
  fallbackQuery.set('filters[$or][1][documentId][$eq]', identifier)
  fallbackQuery.set('pagination[page]', '1')
  fallbackQuery.set('pagination[pageSize]', '1')
  Object.entries(extraParams).forEach(([key, value]) => {
    fallbackQuery.set(key, value)
  })

  return fallbackQuery.toString()
}

type MutationOptions = {
  baseUrl: string
  id: string
  method: 'PUT' | 'DELETE'
  body?: string
  // Query that finds the entry by id or documentId, used when the first request is a 404.
  lookupQuery: string
  getEntryIdentifier: (entry: unknown) => string
}

// Sends an authenticated PUT or DELETE. On a 404 it looks the entry up by id or
// documentId and sends the request again with the identifier Strapi knows.
export async function sendMutationWithRetry(
  options: MutationOptions,
): Promise<{ response: Response; targetIdentifier: string }> {
  const { baseUrl, id, method, body, lookupQuery, getEntryIdentifier } = options
  const send = (identifier: string) =>
    fetch(`${baseUrl}/${identifier}`, {
      method,
      headers: buildAuthHeaders(body !== undefined),
      body,
    })

  let targetIdentifier = id
  let response = await send(targetIdentifier)

  if (response.status === 404) {
    const lookupResponse = await fetch(`${baseUrl}?${lookupQuery}`)
    const lookupJson = await parseJsonResponse<{ data: unknown[] }>(
      lookupResponse,
    )
    const matchedEntry = lookupJson.data[0]
    const resolvedIdentifier = matchedEntry
      ? getEntryIdentifier(matchedEntry) || id
      : id

    if (resolvedIdentifier !== id) {
      targetIdentifier = resolvedIdentifier
      response = await send(targetIdentifier)
    }
  }

  return { response, targetIdentifier }
}
