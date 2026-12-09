// large-file: Strapi API module that predates the size rule; splitting it is a separate task
import type {
  Dish,
  DishPayload,
  Place,
  PlacePayload,
  PlacesListResponse,
  PlacesQueryParams,
} from './types'
import { clearAuthToken, getAuthToken } from '@/shared/auth/token'

const BASE_URL = 'https://api.mike-le.info/api/places'
const DISHES_URL = 'https://api.mike-le.info/api/place-meals'
const API_ORIGIN = 'https://api.mike-le.info'
const UPLOAD_URL = `${API_ORIGIN}/api/upload/`
const PLACE_UPLOAD_FOLDER_PATH = 'places'

type StrapiUploadFile = {
  id: number
  url?: string
}

type UploadProgressCallback = (progressPercent: number) => void

type StrapiPagination = {
  page: number
  pageSize: number
  pageCount: number
  total: number
}

type StrapiListResponse<T> = {
  data: T[]
  meta?: {
    pagination?: StrapiPagination
  }
}

type StrapiSingleResponse<T> = {
  data: T | null
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string')
  }
  return []
}

function parseOptionalNumber(value: unknown): number | undefined {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsedValue = Number(value)
    return Number.isFinite(parsedValue) ? parsedValue : undefined
  }
  return undefined
}

function parseOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function resolveImageUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim().length === 0) return undefined
  if (value.startsWith('http://') || value.startsWith('https://')) return value
  if (value.startsWith('/')) return `${API_ORIGIN}${value}`
  return value
}

function extractEntryRecord(entry: unknown): Record<string, unknown> {
  return isObject(entry) ? entry : {}
}

function extractEntryAttributes(
  entryRecord: Record<string, unknown>,
): Record<string, unknown> {
  return isObject(entryRecord.attributes) ? entryRecord.attributes : entryRecord
}

function getEntryIdentifier(entry: unknown): string {
  const entryRecord = extractEntryRecord(entry)
  const entryAttributes = extractEntryAttributes(entryRecord)

  const documentId =
    typeof entryRecord.documentId === 'string'
      ? entryRecord.documentId
      : typeof entryAttributes.documentId === 'string'
        ? entryAttributes.documentId
        : undefined

  const numericOrStringId = entryRecord.id ?? entryAttributes.id
  return documentId ?? String(numericOrStringId ?? '')
}

function parsePlaceMeals(value: unknown): Dish[] {
  // Strapi 5 returns relations as { data: [...] } or a plain array depending on populate.
  const items = Array.isArray(value)
    ? value
    : isObject(value) && Array.isArray(value.data)
      ? value.data
      : []
  return items.filter(isObject).map((rawEntry) => {
    const attrs = extractEntryAttributes(rawEntry)
    return {
      id: getEntryIdentifier(rawEntry),
      description:
        typeof attrs.description === 'string' ? attrs.description : '',
      imageUrl: resolveImageUrl(attrs.imageUrl),
      rating: parseOptionalNumber(attrs.rating),
    }
  })
}

function normalizeDish(entry: unknown): Dish {
  const rawEntry = extractEntryRecord(entry)
  const attrs = extractEntryAttributes(rawEntry)
  return {
    id: getEntryIdentifier(entry),
    description: typeof attrs.description === 'string' ? attrs.description : '',
    imageUrl: resolveImageUrl(attrs.imageUrl),
    rating: parseOptionalNumber(attrs.rating),
  }
}

function normalizePlace(entry: unknown): Place {
  const rawEntry = extractEntryRecord(entry)
  const a = extractEntryAttributes(rawEntry)

  return {
    id: getEntryIdentifier(entry),
    name: typeof a.name === 'string' ? a.name : '',
    address: parseOptionalString(a.address),
    city: parseOptionalString(a.city),
    country: parseOptionalString(a.country),
    tags: parseStringArray(a.tags),
    rating: parseOptionalNumber(a.rating) ?? 0,
    description: parseOptionalString(a.description),
    isFavorite: Boolean(a.isFavorite),
    visitedAt: parseOptionalString(a.visitedAt),
    priceLevel: parseOptionalNumber(a.priceLevel),
    coverImageUrl: resolveImageUrl(a.coverImageUrl),
    placeMeals: parsePlaceMeals(a.placeMeals),
  }
}

function toPlaceCreatePayload(payload: PlacePayload): PlacePayload {
  return {
    ...payload,
    tags: payload.tags ?? [],
    rating: payload.rating ?? 0,
    isFavorite: payload.isFavorite ?? false,
  }
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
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

function redirectToLogin(): void {
  if (typeof window === 'undefined') return
  if (window.location.pathname.startsWith('/auth')) return
  const redirectPath = `${window.location.pathname}${window.location.search}`
  const redirectQuery = new URLSearchParams({ redirect: redirectPath })
  window.location.assign(`/auth?${redirectQuery.toString()}`)
}

function handleProtectedAuthFailure(status: number): void {
  if (status !== 401 && status !== 403) return
  clearAuthToken()
  redirectToLogin()
}

async function parseProtectedJsonResponse<T>(response: Response): Promise<T> {
  if (!response.ok) handleProtectedAuthFailure(response.status)
  return parseJsonResponse<T>(response)
}

function buildSingleEntryFallbackQuery(identifier: string): string {
  const fallbackQuery = new URLSearchParams()
  fallbackQuery.set('filters[$or][0][id][$eq]', identifier)
  fallbackQuery.set('filters[$or][1][documentId][$eq]', identifier)
  fallbackQuery.set('pagination[page]', '1')
  fallbackQuery.set('pagination[pageSize]', '1')
  fallbackQuery.set('populate[placeMeals]', 'true')
  return fallbackQuery.toString()
}

async function resolveMutationIdentifier(identifier: string): Promise<string> {
  const response = await fetch(
    `${BASE_URL}?${buildSingleEntryFallbackQuery(identifier)}`,
  )
  const responseJson =
    await parseJsonResponse<StrapiListResponse<unknown>>(response)
  const matchedEntry = responseJson.data[0]
  if (!matchedEntry) return identifier
  return getEntryIdentifier(matchedEntry) || identifier
}

function buildListQuery(params: PlacesQueryParams): string {
  const searchParams = new URLSearchParams()
  const page = Math.max(1, params.page ?? 1)
  const pageSize = Math.max(1, params.pageSize ?? 6)

  searchParams.set('pagination[page]', String(page))
  searchParams.set('pagination[pageSize]', String(pageSize))
  searchParams.set('sort[0]', 'updatedAt:desc')
  searchParams.set('populate[placeMeals]', 'true')

  const search = params.search?.trim()
  if (search) {
    searchParams.set('filters[$or][0][name][$containsi]', search)
    searchParams.set('filters[$or][1][address][$containsi]', search)
    searchParams.set('filters[$or][2][city][$containsi]', search)
  }

  params.tags?.forEach((tag, index) => {
    searchParams.set(`filters[$and][${index}][tags][$containsi]`, tag)
  })

  return searchParams.toString()
}

function buildAuthHeaders(includeJsonContentType = true): HeadersInit {
  const token = getAuthToken()
  return {
    ...(includeJsonContentType ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

export async function getPlaces(
  params: PlacesQueryParams = {},
): Promise<PlacesListResponse> {
  const query = buildListQuery(params)
  const response = await fetch(`${BASE_URL}?${query}`)
  const responseJson =
    await parseJsonResponse<StrapiListResponse<unknown>>(response)

  const page = Math.max(1, params.page ?? 1)
  const pageSize = Math.max(1, params.pageSize ?? 6)

  const fallbackPagination: StrapiPagination = {
    page,
    pageSize,
    pageCount: 1,
    total: responseJson.data.length,
  }

  return {
    data: responseJson.data.map(normalizePlace),
    meta: {
      pagination: responseJson.meta?.pagination ?? fallbackPagination,
    },
  }
}

export async function getAllPlaces(): Promise<Place[]> {
  const pageSize = 100
  let page = 1
  let pageCount = 1
  const all: Place[] = []

  while (page <= pageCount) {
    const response = await getPlaces({ page, pageSize })
    all.push(...response.data)
    pageCount = response.meta.pagination.pageCount
    page += 1
  }

  return all
}

export async function getPlaceTags(): Promise<string[]> {
  const pageSize = 100
  let page = 1
  let pageCount = 1
  const tagsSet = new Set<string>()

  while (page <= pageCount) {
    const response = await getPlaces({ page, pageSize })
    response.data.forEach((place) => {
      place.tags.forEach((tag) => tagsSet.add(tag))
    })
    pageCount = response.meta.pagination.pageCount
    page += 1
  }

  return [...tagsSet].sort((a, b) => a.localeCompare(b))
}

export async function getPlaceById(id: string): Promise<Place> {
  const response = await fetch(`${BASE_URL}/${id}?populate[placeMeals]=true`)

  if (response.ok) {
    const responseJson =
      await parseJsonResponse<StrapiSingleResponse<unknown>>(response)
    if (!responseJson.data) {
      throw new Error(`Place with id "${id}" was not found`)
    }
    return normalizePlace(responseJson.data)
  }

  if (response.status !== 403 && response.status !== 404) {
    await parseJsonResponse<StrapiSingleResponse<unknown>>(response)
  }

  const fallbackResponse = await fetch(
    `${BASE_URL}?${buildSingleEntryFallbackQuery(id)}`,
  )
  const fallbackJson =
    await parseJsonResponse<StrapiListResponse<unknown>>(fallbackResponse)
  const fallbackPlace = fallbackJson.data[0]

  if (!fallbackPlace) {
    throw new Error(`Place with id "${id}" was not found`)
  }

  return normalizePlace(fallbackPlace)
}

export async function createPlace(payload: PlacePayload): Promise<Place> {
  const response = await fetch(BASE_URL, {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: JSON.stringify({ data: toPlaceCreatePayload(payload) }),
  })
  const responseJson =
    await parseProtectedJsonResponse<StrapiSingleResponse<unknown>>(response)

  if (!responseJson.data) {
    throw new Error('Failed to create place')
  }

  return normalizePlace(responseJson.data)
}

export async function updatePlace(
  id: string,
  payload: PlacePayload,
): Promise<Place> {
  const requestBody = JSON.stringify({ data: payload })
  let targetIdentifier = id
  let response = await fetch(`${BASE_URL}/${targetIdentifier}`, {
    method: 'PUT',
    headers: buildAuthHeaders(),
    body: requestBody,
  })

  if (response.status === 404) {
    const resolvedIdentifier = await resolveMutationIdentifier(id)
    if (resolvedIdentifier !== id) {
      targetIdentifier = resolvedIdentifier
      response = await fetch(`${BASE_URL}/${targetIdentifier}`, {
        method: 'PUT',
        headers: buildAuthHeaders(),
        body: requestBody,
      })
    }
  }

  const responseJson =
    await parseProtectedJsonResponse<StrapiSingleResponse<unknown>>(response)

  if (!responseJson.data) {
    throw new Error(`Failed to update place with id "${targetIdentifier}"`)
  }

  return normalizePlace(responseJson.data)
}

export async function togglePlaceFavorite(
  id: string,
  isFavorite: boolean,
): Promise<Place> {
  const requestBody = JSON.stringify({ data: { isFavorite } })
  let targetIdentifier = id
  let response = await fetch(`${BASE_URL}/${targetIdentifier}`, {
    method: 'PUT',
    headers: buildAuthHeaders(),
    body: requestBody,
  })

  if (response.status === 404) {
    const resolvedIdentifier = await resolveMutationIdentifier(id)
    if (resolvedIdentifier !== id) {
      targetIdentifier = resolvedIdentifier
      response = await fetch(`${BASE_URL}/${targetIdentifier}`, {
        method: 'PUT',
        headers: buildAuthHeaders(),
        body: requestBody,
      })
    }
  }

  const responseJson =
    await parseProtectedJsonResponse<StrapiSingleResponse<unknown>>(response)

  if (!responseJson.data) {
    throw new Error(`Failed to update place with id "${targetIdentifier}"`)
  }

  return normalizePlace(responseJson.data)
}

export async function deletePlace(id: string): Promise<void> {
  let targetIdentifier = id
  let response = await fetch(`${BASE_URL}/${targetIdentifier}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  })

  if (response.status === 404) {
    const resolvedIdentifier = await resolveMutationIdentifier(id)
    if (resolvedIdentifier !== id) {
      targetIdentifier = resolvedIdentifier
      response = await fetch(`${BASE_URL}/${targetIdentifier}`, {
        method: 'DELETE',
        headers: buildAuthHeaders(false),
      })
    }
  }

  if (!response.ok) {
    handleProtectedAuthFailure(response.status)
    throw new Error(`Failed to delete place with id "${targetIdentifier}"`)
  }
}

function getUploadFileIdFromMetadataUrl(imageUrl: string): number | null {
  let parsedUrl: URL
  try {
    parsedUrl = new URL(imageUrl, API_ORIGIN)
  } catch {
    return null
  }
  const m = parsedUrl.pathname.match(/^\/api\/upload\/files\/(\d+)$/)
  if (!m) return null
  const parsedId = Number(m[1])
  return Number.isFinite(parsedId) ? parsedId : null
}

function resolveUploadPath(imageUrl: string): string | null {
  if (imageUrl.startsWith(API_ORIGIN)) return imageUrl.slice(API_ORIGIN.length)
  if (imageUrl.startsWith('/')) return imageUrl
  return null
}

function parseUploadFilesList(value: unknown): StrapiUploadFile[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((entry): entry is Record<string, unknown> => isObject(entry))
    .map((entry) => ({
      id: Number(entry.id),
      url: typeof entry.url === 'string' ? entry.url : undefined,
    }))
    .filter((entry) => Number.isFinite(entry.id))
}

async function resolveUploadFileIdByUrl(
  imageUrl: string,
): Promise<number | null> {
  const metadataFileId = getUploadFileIdFromMetadataUrl(imageUrl)
  if (metadataFileId) return metadataFileId

  const uploadPath = resolveUploadPath(imageUrl)
  if (!uploadPath) return null

  const searchParams = new URLSearchParams()
  searchParams.set('filters[$or][0][url][$eq]', uploadPath)
  searchParams.set('filters[$or][1][url][$eq]', imageUrl)
  searchParams.set('pagination[page]', '1')
  searchParams.set('pagination[pageSize]', '1')

  const response = await fetch(
    `${API_ORIGIN}/api/upload/files?${searchParams.toString()}`,
    { headers: buildAuthHeaders(false) },
  )
  const responseJson = await parseProtectedJsonResponse<unknown>(response)
  const uploadFiles = parseUploadFilesList(responseJson)
  return uploadFiles[0]?.id ?? null
}

export async function uploadPlaceImage(
  file: File,
  onProgress?: UploadProgressCallback,
): Promise<string> {
  const formData = new FormData()
  formData.append('files', file)
  formData.append('path', PLACE_UPLOAD_FOLDER_PATH)
  formData.append(
    'fileInfo',
    JSON.stringify({
      name: file.name,
      alternativeText: file.name,
      folderPath: PLACE_UPLOAD_FOLDER_PATH,
    }),
  )

  const responseJson = await new Promise<StrapiUploadFile[]>(
    (resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', UPLOAD_URL)
      const token = getAuthToken()
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)

      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable || !onProgress) return
        onProgress(Math.round((event.loaded / event.total) * 100))
      }

      xhr.onload = () => {
        if (xhr.status < 200 || xhr.status >= 300) {
          handleProtectedAuthFailure(xhr.status)
          reject(new Error(`Image upload failed with status ${xhr.status}`))
          return
        }
        try {
          resolve(JSON.parse(xhr.responseText) as StrapiUploadFile[])
        } catch {
          reject(new Error('Invalid upload response payload'))
        }
      }

      xhr.onerror = () =>
        reject(new Error('Network error while uploading image'))
      xhr.send(formData)
    },
  )

  const uploadedFile = responseJson[0]
  if (!uploadedFile?.id) throw new Error('Failed to upload image')

  const uploadedImageUrl = resolveImageUrl(uploadedFile.url)
  if (uploadedImageUrl) return uploadedImageUrl
  throw new Error('Upload succeeded but image URL is missing in response')
}

export async function deletePlaceImageByUrl(imageUrl: string): Promise<void> {
  const uploadFileId = await resolveUploadFileIdByUrl(imageUrl)
  if (!uploadFileId) return

  const response = await fetch(
    `${API_ORIGIN}/api/upload/files/${uploadFileId}`,
    { method: 'DELETE', headers: buildAuthHeaders(false) },
  )

  if (!response.ok) {
    handleProtectedAuthFailure(response.status)
    throw new Error(`Failed to delete uploaded image with id "${uploadFileId}"`)
  }
}

export async function createDish(payload: DishPayload): Promise<Dish> {
  const response = await fetch(DISHES_URL, {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: JSON.stringify({ data: payload }),
  })
  const responseJson =
    await parseProtectedJsonResponse<StrapiSingleResponse<unknown>>(response)
  if (!responseJson.data) throw new Error('Failed to create dish')
  return normalizeDish(responseJson.data)
}

export async function updateDish(
  id: string,
  payload: Partial<DishPayload>,
): Promise<Dish> {
  const response = await fetch(`${DISHES_URL}/${id}`, {
    method: 'PUT',
    headers: buildAuthHeaders(),
    body: JSON.stringify({ data: payload }),
  })
  const responseJson =
    await parseProtectedJsonResponse<StrapiSingleResponse<unknown>>(response)
  if (!responseJson.data) throw new Error(`Failed to update dish "${id}"`)
  return normalizeDish(responseJson.data)
}

export async function deleteDish(id: string): Promise<void> {
  const response = await fetch(`${DISHES_URL}/${id}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  })
  if (!response.ok) {
    handleProtectedAuthFailure(response.status)
    throw new Error(`Failed to delete dish "${id}"`)
  }
}
