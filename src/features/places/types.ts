export type Dish = {
  description: string
  imageUrl?: string
  rating?: number
}

export type Place = {
  id: string
  name: string
  address?: string
  city?: string
  country?: string
  latitude: number
  longitude: number
  googlePlaceId?: string
  tags: string[]
  rating: number
  description?: string
  isFavorite: boolean
  visitedAt?: string
  priceLevel?: number
  coverImageUrl?: string
  placeMeals: Dish[]
}

export type PlacePayload = {
  name: string
  address?: string
  city?: string
  country?: string
  latitude: number
  longitude: number
  googlePlaceId?: string
  tags?: string[]
  rating?: number
  description?: string
  isFavorite?: boolean
  visitedAt?: string
  priceLevel?: number
  coverImageUrl?: string | null
}

export type PlacesQueryParams = {
  search?: string
  tags?: string[]
  page?: number
  pageSize?: number
}

export type PlacesPaginationMeta = {
  page: number
  pageSize: number
  pageCount: number
  total: number
}

export type PlacesListResponse = {
  data: Place[]
  meta: {
    pagination: PlacesPaginationMeta
  }
}
