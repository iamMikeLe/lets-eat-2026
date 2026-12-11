export type Recipe = {
  id: string
  name: string
  description?: string
  tags: string[]
  rating: number
  isFavorite: boolean
  imageUrl?: string
  prepTime?: number
  cookTime?: number
  servings?: number
  ingredients: string[]
  instructions: string[]
}

export type RecipePayload = {
  name: string
  description?: string | null
  tags?: string[]
  rating?: number
  isFavorite?: boolean
  imageUrl?: string | null
  prepTime?: number | null
  cookTime?: number | null
  servings?: number | null
  ingredients?: string[]
  instructions?: string[]
}

export type RecipesQueryParams = {
  search?: string
  tags?: string[]
  page?: number
  pageSize?: number
}

export type RecipesPaginationMeta = {
  page: number
  pageSize: number
  pageCount: number
  total: number
}

export type RecipesListResponse = {
  data: Recipe[]
  meta: {
    pagination: RecipesPaginationMeta
  }
}
