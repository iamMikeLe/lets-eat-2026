import type { Recipe, RecipePayload } from './types'
import { API_ORIGIN, isObject } from './strapi'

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

export function resolveImageUrl(value: unknown): string | undefined {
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

export function getEntryIdentifier(entry: unknown): string {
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

export function normalizeRecipe(entry: unknown): Recipe {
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

export function toRecipeCreatePayload(payload: RecipePayload): RecipePayload {
  return {
    ...payload,
    tags: payload.tags ?? [],
    ingredients: payload.ingredients ?? [],
    instructions: payload.instructions ?? [],
    rating: payload.rating ?? 0,
    isFavorite: payload.isFavorite ?? false,
  }
}
