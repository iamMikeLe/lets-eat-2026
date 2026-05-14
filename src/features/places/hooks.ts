import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  createPlace,
  deletePlace,
  getPlaceById,
  getPlaces,
  getPlaceTags,
  togglePlaceFavorite,
  updatePlace,
} from './api'
import type { PlacePayload, PlacesQueryParams } from './types'

export const placesQueryKey = ['places'] as const
export const placeTagsQueryKey = [...placesQueryKey, 'tags'] as const

export const placeQueryKey = (id: string) => [...placesQueryKey, id] as const

export function usePlaces(params: PlacesQueryParams = {}) {
  return useQuery({
    queryKey: [...placesQueryKey, params],
    queryFn: () => getPlaces(params),
  })
}

export function useInfinitePlaces(
  params: Omit<PlacesQueryParams, 'page'> & { pageSize?: number } = {},
) {
  const pageSize = params.pageSize ?? 6

  return useInfiniteQuery({
    queryKey: [...placesQueryKey, 'infinite', { ...params, pageSize }],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getPlaces({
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

export function usePlaceTags() {
  return useQuery({
    queryKey: placeTagsQueryKey,
    queryFn: getPlaceTags,
  })
}

export function usePlace(id: string) {
  return useQuery({
    queryKey: placeQueryKey(id),
    queryFn: () => getPlaceById(id),
    enabled: id.length > 0,
  })
}

export function useCreatePlace() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: PlacePayload) => createPlace(payload),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: placesQueryKey }),
        queryClient.invalidateQueries({ queryKey: placeTagsQueryKey }),
      ])
    },
  })
}

export function useUpdatePlace(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: PlacePayload) => updatePlace(id, payload),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: placesQueryKey }),
        queryClient.invalidateQueries({ queryKey: placeQueryKey(id) }),
        queryClient.invalidateQueries({ queryKey: placeTagsQueryKey }),
      ])
    },
  })
}

export function useDeletePlace() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deletePlace(id),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: placesQueryKey }),
        queryClient.invalidateQueries({ queryKey: placeTagsQueryKey }),
      ])
    },
  })
}

export function useTogglePlaceFavorite() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, isFavorite }: { id: string; isFavorite: boolean }) =>
      togglePlaceFavorite(id, isFavorite),
    onSuccess: (_place, variables) => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: placesQueryKey }),
        queryClient.invalidateQueries({
          queryKey: placeQueryKey(variables.id),
        }),
      ])
    },
  })
}
