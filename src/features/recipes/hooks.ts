import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  createRecipe,
  deleteMealImageByUrl,
  deleteRecipe,
  getRecipeById,
  getRecipes,
  getRecipeTags,
  toggleRecipeFavorite,
  updateRecipe,
  uploadMealImage,
  type UploadProgressCallback,
} from './api'
export { RecipeNotFoundError } from './api'
import type { RecipePayload, RecipesQueryParams } from './types'

export const recipesQueryKey = ['recipes'] as const
export const recipeTagsQueryKey = [...recipesQueryKey, 'tags'] as const

export const recipeQueryKey = (id: string) => [...recipesQueryKey, id] as const

export function useRecipes(params: RecipesQueryParams = {}) {
  return useQuery({
    queryKey: [...recipesQueryKey, params],
    queryFn: () => getRecipes(params),
  })
}

export function useInfiniteRecipes(
  params: Omit<RecipesQueryParams, 'page'> & { pageSize?: number } = {},
) {
  const pageSize = params.pageSize ?? 6

  return useInfiniteQuery({
    queryKey: [...recipesQueryKey, 'infinite', { ...params, pageSize }],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getRecipes({
        ...params,
        page: pageParam,
        pageSize,
      }),
    getNextPageParam: (lastPage) => {
      const { page, pageCount } = lastPage.meta.pagination
      return page < pageCount ? page + 1 : undefined
    },
  })
}

export function useRecipeTags() {
  return useQuery({
    queryKey: recipeTagsQueryKey,
    queryFn: getRecipeTags,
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
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: recipesQueryKey }),
        queryClient.invalidateQueries({ queryKey: recipeTagsQueryKey }),
      ])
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
        queryClient.invalidateQueries({ queryKey: recipeTagsQueryKey }),
      ])
    },
  })
}

export function useDeleteRecipe() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteRecipe(id),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: recipesQueryKey }),
        queryClient.invalidateQueries({ queryKey: recipeTagsQueryKey }),
      ])
    },
  })
}

export function useToggleRecipeFavorite() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, isFavorite }: { id: string; isFavorite: boolean }) =>
      toggleRecipeFavorite(id, isFavorite),
    onSuccess: (_recipe, variables) => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: recipesQueryKey }),
        queryClient.invalidateQueries({
          queryKey: recipeQueryKey(variables.id),
        }),
      ])
    },
  })
}

export function useUploadMealImage() {
  return useMutation({
    mutationFn: ({
      file,
      onProgress,
    }: {
      file: File
      onProgress?: UploadProgressCallback
    }) => uploadMealImage(file, onProgress),
  })
}

export function useDeleteMealImage() {
  return useMutation({
    mutationFn: (imageUrl: string) => deleteMealImageByUrl(imageUrl),
  })
}
