// large-file: Strapi API module that predates the size rule; splitting it is a separate task
import type {
  Recipe,
  RecipePayload,
  RecipesListResponse,
  RecipesQueryParams,
} from './types'
import { clearAuthToken, getAuthToken } from '@/shared/auth/token'

const BASE_URL = 'https://api.mike-le.info/api/meals'
const API_ORIGIN = 'https://api.mike-le.info'
const UPLOAD_URL = `${API_ORIGIN}/api/upload/`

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

type StrapiUploadFile = {
  id: number
  url?: string
}

type UploadProgressCallback = (progressPercent: number) => void

const MEAL_UPLOAD_FOLDER_PATH = 'meals'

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
  if (typeof value === 'number') {
    return value
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    const parsedValue = Number(value)
    return Number.isFinite(parsedValue) ? parsedValue : undefined
  }

  return undefined
}

function resolveImageUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return undefined
  }

  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value
  }

  if (value.startsWith('/')) {
    return `${API_ORIGIN}${value}`
  }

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

function normalizeRecipe(entry: unknown): Recipe {
  const rawEntry = extractEntryRecord(entry)
  const rawAttributes = extractEntryAttributes(rawEntry)

  return {
    id: getEntryIdentifier(entry),
    name: typeof rawAttributes.name === 'string' ? rawAttributes.name : '',
    description:
      typeof rawAttributes.description === 'string'
        ? rawAttributes.description
        : undefined,
    tags: parseStringArray(rawAttributes.tags),
    rating: parseOptionalNumber(rawAttributes.rating) ?? 0,
    isFavorite: Boolean(rawAttributes.isFavorite),
    imageUrl: resolveImageUrl(rawAttributes.imageUrl),
    prepTime: parseOptionalNumber(rawAttributes.prepTime),
    cookTime: parseOptionalNumber(rawAttributes.cookTime),
    servings: parseOptionalNumber(rawAttributes.servings),
    ingredients: parseStringArray(rawAttributes.ingredients),
    instructions: parseStringArray(rawAttributes.instructions),
  }
}

function toRecipeCreatePayload(payload: RecipePayload): RecipePayload {
  return {
    ...payload,
    tags: payload.tags ?? [],
    ingredients: payload.ingredients ?? [],
    instructions: payload.instructions ?? [],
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
  if (typeof window === 'undefined') {
    return
  }

  if (window.location.pathname.startsWith('/auth')) {
    return
  }

  const redirectPath = `${window.location.pathname}${window.location.search}`
  const redirectQuery = new URLSearchParams({ redirect: redirectPath })
  window.location.assign(`/auth?${redirectQuery.toString()}`)
}

function handleProtectedAuthFailure(status: number): void {
  if (status !== 401 && status !== 403) {
    return
  }

  clearAuthToken()
  redirectToLogin()
}

async function parseProtectedJsonResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    handleProtectedAuthFailure(response.status)
  }

  return parseJsonResponse<T>(response)
}

function buildSingleEntryFallbackQuery(identifier: string): string {
  const fallbackQuery = new URLSearchParams()
  fallbackQuery.set('filters[$or][0][id][$eq]', identifier)
  fallbackQuery.set('filters[$or][1][documentId][$eq]', identifier)
  fallbackQuery.set('pagination[page]', '1')
  fallbackQuery.set('pagination[pageSize]', '1')

  return fallbackQuery.toString()
}

async function resolveMutationIdentifier(identifier: string): Promise<string> {
  const response = await fetch(
    `${BASE_URL}?${buildSingleEntryFallbackQuery(identifier)}`,
  )
  const responseJson =
    await parseJsonResponse<StrapiListResponse<unknown>>(response)
  const matchedEntry = responseJson.data[0]

  if (!matchedEntry) {
    return identifier
  }

  return getEntryIdentifier(matchedEntry) || identifier
}

function buildListQuery(params: RecipesQueryParams): string {
  const searchParams = new URLSearchParams()
  const page = Math.max(1, params.page ?? 1)
  const pageSize = Math.max(1, params.pageSize ?? 6)

  searchParams.set('pagination[page]', String(page))
  searchParams.set('pagination[pageSize]', String(pageSize))
  searchParams.set('sort[0]', 'updatedAt:desc')

  const search = params.search?.trim()
  if (search) {
    searchParams.set('filters[$or][0][name][$containsi]', search)
    searchParams.set('filters[$or][1][description][$containsi]', search)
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

function getUploadFileIdFromMetadataUrl(imageUrl: string): number | null {
  let parsedUrl: URL

  try {
    parsedUrl = new URL(imageUrl, API_ORIGIN)
  } catch {
    return null
  }

  const metadataMatch = parsedUrl.pathname.match(
    /^\/api\/upload\/files\/(\d+)$/,
  )
  if (!metadataMatch) {
    return null
  }

  const parsedId = Number(metadataMatch[1])
  return Number.isFinite(parsedId) ? parsedId : null
}

function resolveUploadPath(imageUrl: string): string | null {
  if (imageUrl.startsWith(API_ORIGIN)) {
    return imageUrl.slice(API_ORIGIN.length)
  }

  if (imageUrl.startsWith('/')) {
    return imageUrl
  }

  return null
}

function parseUploadFilesList(value: unknown): StrapiUploadFile[] {
  if (!Array.isArray(value)) {
    return []
  }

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
  if (metadataFileId) {
    return metadataFileId
  }

  const uploadPath = resolveUploadPath(imageUrl)
  if (!uploadPath) {
    return null
  }

  const searchParams = new URLSearchParams()
  searchParams.set('filters[$or][0][url][$eq]', uploadPath)
  searchParams.set('filters[$or][1][url][$eq]', imageUrl)
  searchParams.set('pagination[page]', '1')
  searchParams.set('pagination[pageSize]', '1')

  const response = await fetch(
    `${API_ORIGIN}/api/upload/files?${searchParams.toString()}`,
    {
      headers: buildAuthHeaders(false),
    },
  )
  const responseJson = await parseProtectedJsonResponse<unknown>(response)
  const uploadFiles = parseUploadFilesList(responseJson)
  const uploadFile = uploadFiles[0]

  if (!uploadFile) {
    return null
  }

  return uploadFile.id
}

export async function uploadMealImage(
  file: File,
  onProgress?: UploadProgressCallback,
): Promise<string> {
  const formData = new FormData()
  formData.append('files', file)
  formData.append('path', MEAL_UPLOAD_FOLDER_PATH)
  formData.append(
    'fileInfo',
    JSON.stringify({
      name: file.name,
      alternativeText: file.name,
      folderPath: MEAL_UPLOAD_FOLDER_PATH,
    }),
  )

  const responseJson = await new Promise<StrapiUploadFile[]>(
    (resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', UPLOAD_URL)
      const token = getAuthToken()

      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`)
      }

      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable || !onProgress) {
          return
        }

        const progressPercent = Math.round((event.loaded / event.total) * 100)
        onProgress(progressPercent)
      }

      xhr.onload = () => {
        if (xhr.status < 200 || xhr.status >= 300) {
          handleProtectedAuthFailure(xhr.status)
          reject(new Error(`Image upload failed with status ${xhr.status}`))
          return
        }

        try {
          const parsedResponse = JSON.parse(
            xhr.responseText,
          ) as StrapiUploadFile[]
          resolve(parsedResponse)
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

  if (!uploadedFile?.id) {
    throw new Error('Failed to upload meal image')
  }

  const uploadedImageUrl = resolveImageUrl(uploadedFile.url)

  if (uploadedImageUrl) {
    return uploadedImageUrl
  }

  throw new Error('Upload succeeded but image URL is missing in response')
}

export async function deleteMealImageByUrl(imageUrl: string): Promise<void> {
  const uploadFileId = await resolveUploadFileIdByUrl(imageUrl)

  if (!uploadFileId) {
    return
  }

  const response = await fetch(
    `${API_ORIGIN}/api/upload/files/${uploadFileId}`,
    {
      method: 'DELETE',
      headers: buildAuthHeaders(false),
    },
  )

  if (!response.ok) {
    handleProtectedAuthFailure(response.status)
    throw new Error(`Failed to delete uploaded image with id "${uploadFileId}"`)
  }
}

export async function getRecipes(
  params: RecipesQueryParams = {},
): Promise<RecipesListResponse> {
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
    data: responseJson.data.map(normalizeRecipe),
    meta: {
      pagination: responseJson.meta?.pagination ?? fallbackPagination,
    },
  }
}

export async function getRecipeTags(): Promise<string[]> {
  const pageSize = 100
  let page = 1
  let pageCount = 1
  const tagsSet = new Set<string>()

  while (page <= pageCount) {
    const response = await getRecipes({ page, pageSize })
    response.data.forEach((recipe) => {
      recipe.tags.forEach((tag) => tagsSet.add(tag))
    })

    pageCount = response.meta.pagination.pageCount
    page += 1
  }

  return [...tagsSet].sort((a, b) => a.localeCompare(b))
}

export async function getRecipeById(id: string): Promise<Recipe> {
  const response = await fetch(`${BASE_URL}/${id}`)

  if (response.ok) {
    const responseJson =
      await parseJsonResponse<StrapiSingleResponse<unknown>>(response)

    if (!responseJson.data) {
      throw new Error(`Recipe with id "${id}" was not found`)
    }

    return normalizeRecipe(responseJson.data)
  }

  if (response.status !== 403 && response.status !== 404) {
    await parseJsonResponse<StrapiSingleResponse<unknown>>(response)
  }

  const fallbackResponse = await fetch(
    `${BASE_URL}?${buildSingleEntryFallbackQuery(id)}`,
  )
  const fallbackJson =
    await parseJsonResponse<StrapiListResponse<unknown>>(fallbackResponse)
  const fallbackMeal = fallbackJson.data[0]

  if (!fallbackMeal) {
    throw new Error(`Recipe with id "${id}" was not found`)
  }

  return normalizeRecipe(fallbackMeal)
}

export async function createRecipe(payload: RecipePayload): Promise<Recipe> {
  const response = await fetch(BASE_URL, {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: JSON.stringify({ data: toRecipeCreatePayload(payload) }),
  })
  const responseJson =
    await parseProtectedJsonResponse<StrapiSingleResponse<unknown>>(response)

  if (!responseJson.data) {
    throw new Error('Failed to create recipe')
  }

  return normalizeRecipe(responseJson.data)
}

export async function updateRecipe(
  id: string,
  payload: RecipePayload,
): Promise<Recipe> {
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
    throw new Error(`Failed to update recipe with id "${targetIdentifier}"`)
  }

  return normalizeRecipe(responseJson.data)
}

export async function toggleRecipeFavorite(
  id: string,
  isFavorite: boolean,
): Promise<Recipe> {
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
    throw new Error(
      `Failed to update favorite state for recipe "${targetIdentifier}"`,
    )
  }

  return normalizeRecipe(responseJson.data)
}

export async function deleteRecipe(id: string): Promise<void> {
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
    throw new Error(`Failed to delete recipe with id "${targetIdentifier}"`)
  }
}
