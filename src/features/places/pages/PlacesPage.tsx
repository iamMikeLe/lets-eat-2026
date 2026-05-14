import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useAuth } from '@/features/auth/useAuth'
import { PlaceList } from '@/features/places/components/PlaceList'
import {
  useInfinitePlaces,
  usePlaceTags,
  useTogglePlaceFavorite,
} from '@/features/places/hooks'
import type { Place } from '@/features/places/types'
import { AppHeader } from '@/shared/components/AppHeader'
import { AppNavBottom } from '@/shared/components/AppNav'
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
    <div className="min-h-screen bg-gradient-to-b from-secondary/40 via-background to-background">
      <AppHeader addHref="/places/new" addLabel="Add place" />

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 pb-24 sm:px-6 sm:py-8">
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
                className="inline-flex items-center gap-2 text-sm font-medium text-foreground"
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
                    const isActive = selectedTags.includes(tag)
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={
                          isActive
                            ? 'inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground'
                            : 'inline-flex h-8 items-center rounded-md border border-input px-3 text-xs font-medium text-muted-foreground'
                        }
                      >
                        {tag}
                      </button>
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

          {placesQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading places...</p>
          ) : null}

          {placesQuery.isError ? (
            <p className="text-sm text-red-600">Could not load places.</p>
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

      <AppNavBottom />
    </div>
  )
}
