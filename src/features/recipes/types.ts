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
  description?: string
  tags?: string[]
  rating?: number
  isFavorite?: boolean
  imageUrl?: string
  prepTime?: number
  cookTime?: number
  servings?: number
  ingredients?: string[]
  instructions?: string[]
}
