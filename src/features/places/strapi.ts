export {
  buildAuthHeaders,
  buildSingleEntryFallbackQuery,
  handleProtectedAuthFailure,
  isObject,
  parseJsonResponse,
  parseProtectedJsonResponse,
  sendMutationWithRetry,
} from '@/shared/lib/strapiRequest'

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
