import { Search, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useInfiniteRecipes } from '@/features/recipes/hooks'
import type { Recipe } from '@/features/recipes/types'
import { EmptyState } from '@/shared/components/EmptyState'
import { Input } from '@/shared/components/ui/input'

import { LibraryCard } from './LibraryCard'

type DishLibraryProps = {
  placedIds: Set<string>
  selectedId: string | undefined
  onSelect: (dish: Recipe) => void
}

export function DishLibrary({
  placedIds,
  selectedId,
  onSelect,
}: DishLibraryProps) {
  const [search, setSearch] = useState('')
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const query = useInfiniteRecipes({ search, pageSize: 12 })
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  const dishes = query.data?.pages.flatMap((page) => page.data) ?? []

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage()
        }
      },
      { rootMargin: '160px' },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  return (
    <section
      aria-label="Dish library"
      className="flex min-h-0 flex-col gap-3 lg:max-h-[calc(100vh-9rem)]"
    >
      <div className="relative">
        <Search
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search dishes"
          aria-label="Search dishes"
          className="rounded-full pl-10"
        />
      </div>

      {query.isError ? (
        <div role="alert">
          <EmptyState
            icon={TriangleAlert}
            title="We couldn't fetch the dishes"
            text="Check your connection and try again."
            action={{ label: 'Try again', onClick: () => void query.refetch() }}
          />
        </div>
      ) : null}

      {query.isLoading ? (
        <p role="status" className="text-muted-foreground">
          Loading dishes...
        </p>
      ) : null}

      {query.isSuccess && dishes.length === 0 ? (
        <p className="text-muted-foreground">
          {search ? 'No dishes match your search.' : 'No dishes yet.'}
        </p>
      ) : null}

      <div className="grid min-h-0 auto-rows-max grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3 lg:grid-cols-2">
        {dishes.map((dish) => (
          <LibraryCard
            key={dish.id}
            dish={dish}
            isPlaced={placedIds.has(dish.id)}
            isSelected={selectedId === dish.id}
            onSelect={onSelect}
          />
        ))}
        <div
          ref={sentinelRef}
          aria-hidden="true"
          className="col-span-full h-4"
        />
      </div>

      {isFetchingNextPage ? (
        <p className="text-center text-muted-foreground">
          Loading more dishes...
        </p>
      ) : null}
    </section>
  )
}
