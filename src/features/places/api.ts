import { getEntryIdentifier, normalizePlace } from './mapping'
import {
  BASE_URL,
  buildAuthHeaders,
  handleProtectedAuthFailure,
  parseJsonResponse,
  parseProtectedJsonResponse,
  type StrapiListResponse,
  type StrapiPagination,
  type StrapiSingleResponse,
} from './strapi'
import type {
  Place,
  PlacePayload,
  PlacesListResponse,
  PlacesQueryParams,
} from './types'

export {
  deletePlaceImageByUrl,
  uploadPlaceImage,
  type UploadProgressCallback,
} from './uploads'
export { createDish, deleteDish, updateDish } from './dishes'

function toPlaceCreatePayload(payload: PlacePayload): PlacePayload {
  return {
    ...payload,
    tags: payload.tags ?? [],
    rating: payload.rating ?? 0,
    isFavorite: payload.isFavorite ?? false,
  }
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
