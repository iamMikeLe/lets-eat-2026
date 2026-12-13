import { API_ORIGIN, isObject } from './strapi'
import type { Dish, Place } from './types'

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

export function resolveImageUrl(value: unknown): string | undefined {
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

export function normalizeDish(entry: unknown): Dish {
  const rawEntry = extractEntryRecord(entry)
  const attrs = extractEntryAttributes(rawEntry)
  return {
    id: getEntryIdentifier(entry),
    description: typeof attrs.description === 'string' ? attrs.description : '',
    imageUrl: resolveImageUrl(attrs.imageUrl),
    rating: parseOptionalNumber(attrs.rating),
  }
}

export function normalizePlace(entry: unknown): Place {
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
