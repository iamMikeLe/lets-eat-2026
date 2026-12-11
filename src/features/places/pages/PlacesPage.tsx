import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useAuth } from '@/features/auth/useAuth'
import { PlaceList } from '@/features/places/components/PlaceList'
import { PlaceListSkeleton } from '@/features/places/components/PlaceListSkeleton'
import {
  useInfinitePlaces,
  usePlaceTags,
  useTogglePlaceFavorite,
} from '@/features/places/hooks'
import type { Place } from '@/features/places/types'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

export function PlacesPage() {
  const { isAuthenticated } = useAuth()
  const [search, setSearch] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [isTagsExpanded, setIsTagsExpanded] = useState(false)
  const pageSize = 6
  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  const placesQuery = useInfinitePlaces({
    search,
    tags: selectedTags,
    pageSize,
  })
  const toggleFavoriteMutation = useTogglePlaceFavorite()
  const tagsQuery = usePlaceTags()

  const places = placesQuery.data?.pages.flatMap((page) => page.data) ?? []
  const totalPlaces = placesQuery.data?.pages[0]?.meta.pagination.total ?? 0
  const hasNextPage = placesQuery.hasNextPage
  const isFetchingNextPage = placesQuery.isFetchingNextPage
  const fetchNextPage = placesQuery.fetchNextPage

  useEffect(() => {
    const sentinelElement = loadMoreRef.current
    if (!sentinelElement) return

    const observer = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0]
        if (firstEntry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage()
        }
      },
      { rootMargin: '160px' },
    )

    observer.observe(sentinelElement)
    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  const toggleTag = (tag: string) => {
    setSelectedTags((currentTags) =>
      currentTags.includes(tag)
        ? currentTags.filter((currentTag) => currentTag !== tag)
        : [...currentTags, tag],
    )
  }

  const clearFilters = () => {
    setSearch('')
    setSelectedTags([])
  }

  const onToggleFavorite = async (place: Place) => {
    await toggleFavoriteMutation.mutateAsync({
      id: place.id,
      isFavorite: !place.isFavorite,
    })
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <section className="space-y-3">
          <div className="space-y-3 rounded-xl border border-border/80 bg-card p-4 text-card-foreground">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search places by name, address, or city"
              />
              <Button type="button" variant="outline" onClick={clearFilters}>
                Clear
              </Button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setIsTagsExpanded((expanded) => !expanded)}
                aria-expanded={isTagsExpanded}
                aria-controls="places-tags-filter"
                className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-foreground"
              >
                <ChevronDown
                  size={16}
                  className={
                    isTagsExpanded
                      ? 'transition-transform'
                      : 'rotate-[-90deg] transition-transform'
                  }
                />
                Tags filter
              </button>

              {isTagsExpanded ? (
                <div id="places-tags-filter" className="flex flex-wrap gap-2">
                  {tagsQuery.data?.map((tag) => {
                    return (
                      <Badge
                        key={tag}
                        selected={selectedTags.includes(tag)}
                        onClick={() => toggleTag(tag)}
                      >
                        {tag}
                      </Badge>
                    )
                  })}
                </div>
              ) : null}
            </div>

            {placesQuery.data ? (
              <p className="text-xs text-muted-foreground">
                {totalPlaces} places total
              </p>
            ) : null}
          </div>

          {placesQuery.isLoading ? <PlaceListSkeleton /> : null}

          {placesQuery.isError ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-3 rounded-lg border border-destructive/40 bg-card p-4 sm:flex-row sm:items-center"
            >
              <p className="flex-1 text-sm font-medium text-destructive">
                Could not load places.
              </p>
              <Button
                variant="outline"
                onClick={() => void placesQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : null}

          {!placesQuery.isLoading && !placesQuery.isError ? (
            <>
              <PlaceList
                places={places}
                canManage={isAuthenticated}
                onToggleFavorite={onToggleFavorite}
                favoriteLoadingById={
                  toggleFavoriteMutation.isPending &&
                  toggleFavoriteMutation.variables
                    ? { [toggleFavoriteMutation.variables.id]: true }
                    : undefined
                }
              />

              {placesQuery.isFetchingNextPage ? (
                <p className="text-sm text-muted-foreground">
                  Loading more places...
                </p>
              ) : null}

              {!placesQuery.hasNextPage && places.length > 0 ? (
                <p className="text-sm text-muted-foreground">
                  You reached the end.
                </p>
              ) : null}

              <div ref={loadMoreRef} className="h-4" aria-hidden="true" />
            </>
          ) : null}
        </section>
      </main>
    </>
  )
}
