import { z } from 'zod'

import type { PlacePayload } from '@/features/places/types'

export const placeSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  tags: z.string().optional(),
  rating: z.string().optional(),
  description: z.string().optional(),
  priceLevel: z.string().optional(),
  visitedAt: z.string().optional(),
})

export type PlaceFormData = z.infer<typeof placeSchema>

// A draft may be unfinished, so it is only checked for shape, not for the form's rules.
export const placeDraftSchema = placeSchema.extend({ name: z.string() })

function parseOptionalNumber(value?: string): number | null {
  if (!value?.trim()) return null
  const next = Number(value)
  return Number.isFinite(next) ? next : null
}

export function buildPlacePayload(
  values: PlaceFormData,
  coverImageUrl: string | null | undefined,
): PlacePayload {
  return {
    name: values.name,
    address: values.address?.trim() || null,
    city: values.city?.trim() || null,
    country: values.country?.trim() || null,
    tags: values.tags
      ? values.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
      : [],
    rating: parseOptionalNumber(values.rating) ?? 0,
    description: values.description?.trim() || null,
    priceLevel: parseOptionalNumber(values.priceLevel),
    visitedAt: values.visitedAt?.trim() || null,
    coverImageUrl,
  }
}
