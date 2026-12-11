import {
  SessionExpiredError,
  isSessionExpiredStatus,
} from '@/shared/auth/sessionExpired'
import { getAuthToken } from '@/shared/auth/token'

export const BASE_URL = 'https://api.mike-le.info/api/places'
export const DISHES_URL = 'https://api.mike-le.info/api/place-meals'
export const API_ORIGIN = 'https://api.mike-le.info'

export type StrapiUploadFile = {
  id: number
  url?: string
}

export type StrapiPagination = {
  page: number
  pageSize: number
  pageCount: number
  total: number
}

export type StrapiListResponse<T> = {
  data: T[]
  meta?: {
    pagination?: StrapiPagination
  }
}

export type StrapiSingleResponse<T> = {
  data: T | null
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export async function parseJsonResponse<T>(response: Response): Promise<T> {
  const responseJson = (await response.json()) as T

  if (!response.ok) {
    const errorMessage =
      isObject(responseJson) && typeof responseJson.error === 'object'
        ? JSON.stringify(responseJson.error)
        : `Request failed with status ${response.status}`
    throw new Error(errorMessage)
  }

  return responseJson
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
  if (!response.ok) handleProtectedAuthFailure(response.status)
  return parseJsonResponse<T>(response)
}

export function buildAuthHeaders(includeJsonContentType = true): HeadersInit {
  const token = getAuthToken()
  return {
    ...(includeJsonContentType ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}
