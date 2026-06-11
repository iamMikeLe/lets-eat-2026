import type { Dish } from '@/features/places/types'

export type FoodItem = Dish & {
  placeId: string
  placeName: string
  placeCity?: string
  placeCountry?: string
}
