export type Dish = {
  id: string
  description: string
  imageUrl?: string
  rating?: number
}

export type DishPayload = {
  description: string
  imageUrl?: string | null
  rating: number
  place?: string
}

export type Place = {
  id: string
  name: string
  address?: string
  city?: string
  country?: string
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
  address?: string | null
  city?: string | null
  country?: string | null
  tags?: string[]
  rating?: number
  description?: string | null
  isFavorite?: boolean
  visitedAt?: string | null
  priceLevel?: number | null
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
