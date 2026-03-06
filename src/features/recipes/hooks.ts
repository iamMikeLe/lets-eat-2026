import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createRecipe,
  deleteRecipe,
  getRecipeById,
  getRecipes,
  updateRecipe,
} from './api'
import type { RecipePayload } from './types'

export const recipesQueryKey = ['recipes'] as const

export const recipeQueryKey = (id: string) => [...recipesQueryKey, id] as const

export function useRecipes() {
  return useQuery({
    queryKey: recipesQueryKey,
    queryFn: getRecipes,
  })
}

export function useRecipe(id: string) {
  return useQuery({
    queryKey: recipeQueryKey(id),
    queryFn: () => getRecipeById(id),
    enabled: id.length > 0,
  })
}

export function useCreateRecipe() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: RecipePayload) => createRecipe(payload),
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: recipesQueryKey })
    },
  })
}

export function useUpdateRecipe(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: RecipePayload) => updateRecipe(id, payload),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: recipesQueryKey }),
        queryClient.invalidateQueries({ queryKey: recipeQueryKey(id) }),
      ])
    },
  })
}

export function useDeleteRecipe() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteRecipe(id),
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: recipesQueryKey })
    },
  })
}
