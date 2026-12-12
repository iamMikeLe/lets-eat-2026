import {
  getEntryIdentifier,
  normalizeRecipe,
  toRecipeCreatePayload,
} from './mapping'
import {
  BASE_URL,
  buildAuthHeaders,
  buildSingleEntryFallbackQuery,
  parseJsonResponse,
  parseProtectedJsonResponse,
  handleProtectedAuthFailure,
  type StrapiListResponse,
  type StrapiPagination,
  type StrapiSingleResponse,
} from './strapi'
import type {
  Recipe,
  RecipePayload,
  RecipesListResponse,
  RecipesQueryParams,
} from './types'

export { deleteMealImageByUrl, uploadMealImage } from './uploads'
export type { UploadProgressCallback } from './uploads'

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

export class RecipeNotFoundError extends Error {
  constructor(id: string) {
    super(`Recipe with id "${id}" was not found`)
    this.name = 'RecipeNotFoundError'
  }
}

export async function getRecipeById(id: string): Promise<Recipe> {
  const response = await fetch(`${BASE_URL}/${id}`)

  if (response.ok) {
    const responseJson =
      await parseJsonResponse<StrapiSingleResponse<unknown>>(response)

    if (!responseJson.data) {
      throw new RecipeNotFoundError(id)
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
    throw new RecipeNotFoundError(id)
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
