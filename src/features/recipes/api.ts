import type {
  Recipe,
  RecipePayload,
  RecipesListResponse,
  RecipesQueryParams,
} from './types'

const BASE_URL = 'https://api.mike-le.info/api/meals'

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
  if (typeof value === 'number') {
    return value
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    const parsedValue = Number(value)
    return Number.isFinite(parsedValue) ? parsedValue : undefined
  }

  return undefined
}

function normalizeRecipe(entry: unknown): Recipe {
  const rawEntry = isObject(entry) ? entry : {}
  const rawAttributes = isObject(rawEntry.attributes)
    ? rawEntry.attributes
    : rawEntry

  return {
    id: String(rawEntry.id ?? rawAttributes.id ?? ''),
    name: typeof rawAttributes.name === 'string' ? rawAttributes.name : '',
    description:
      typeof rawAttributes.description === 'string'
        ? rawAttributes.description
        : undefined,
    tags: parseStringArray(rawAttributes.tags),
    rating: parseOptionalNumber(rawAttributes.rating) ?? 0,
    isFavorite: Boolean(rawAttributes.isFavorite),
    imageUrl:
      typeof rawAttributes.imageUrl === 'string'
        ? rawAttributes.imageUrl
        : undefined,
    prepTime: parseOptionalNumber(rawAttributes.prepTime),
    cookTime: parseOptionalNumber(rawAttributes.cookTime),
    servings: parseOptionalNumber(rawAttributes.servings),
    ingredients: parseStringArray(rawAttributes.ingredients),
    instructions: parseStringArray(rawAttributes.instructions),
  }
}

function toRecipePayload(payload: RecipePayload): RecipePayload {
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

export async function getRecipeById(id: string): Promise<Recipe> {
  const response = await fetch(`${BASE_URL}/${id}`)
  const responseJson =
    await parseJsonResponse<StrapiSingleResponse<unknown>>(response)

  if (!responseJson.data) {
    throw new Error(`Recipe with id "${id}" was not found`)
  }

  return normalizeRecipe(responseJson.data)
}

export async function createRecipe(payload: RecipePayload): Promise<Recipe> {
  const response = await fetch(BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ data: toRecipePayload(payload) }),
  })
  const responseJson =
    await parseJsonResponse<StrapiSingleResponse<unknown>>(response)

  if (!responseJson.data) {
    throw new Error('Failed to create recipe')
  }

  return normalizeRecipe(responseJson.data)
}

export async function updateRecipe(
  id: string,
  payload: RecipePayload,
): Promise<Recipe> {
  const response = await fetch(`${BASE_URL}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ data: toRecipePayload(payload) }),
  })
  const responseJson =
    await parseJsonResponse<StrapiSingleResponse<unknown>>(response)

  if (!responseJson.data) {
    throw new Error(`Failed to update recipe with id "${id}"`)
  }

  return normalizeRecipe(responseJson.data)
}

export async function deleteRecipe(id: string): Promise<void> {
  const response = await fetch(`${BASE_URL}/${id}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error(`Failed to delete recipe with id "${id}"`)
  }
}
