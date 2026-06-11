import { useQuery } from '@tanstack/react-query'

import { getAllPlaces } from '@/features/places/api'

import type { FoodItem } from './types'

export const foodsQueryKey = ['foods'] as const

async function fetchAllFoods(): Promise<FoodItem[]> {
  const places = await getAllPlaces()
  return places.flatMap((place) =>
    place.placeMeals.map((dish) => ({
      ...dish,
      placeId: place.id,
      placeName: place.name,
      placeCity: place.city,
      placeCountry: place.country,
    })),
  )
}

export function useFoods() {
  return useQuery({
    queryKey: foodsQueryKey,
    queryFn: fetchAllFoods,
  })
}
