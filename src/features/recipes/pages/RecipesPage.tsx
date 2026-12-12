import { TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useAuth } from '@/features/auth/useAuth'
import {
  useInfiniteRecipes,
  useRecipeTags,
  useToggleRecipeFavorite,
} from '@/features/recipes/hooks'
import { RecipeFilters } from '@/features/recipes/components/RecipeFilters'
import {
  RecipeList,
  RecipeListSkeleton,
} from '@/features/recipes/components/RecipeList'
import type { Recipe } from '@/features/recipes/types'
import { EmptyState } from '@/shared/components/EmptyState'

export function RecipesPage() {
  const { isAuthenticated } = useAuth()
  const [search, setSearch] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [isExportingPdf, setIsExportingPdf] = useState(false)
  const [hasExportFailed, setHasExportFailed] = useState(false)
  const pageSize = 6
  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  const recipesQuery = useInfiniteRecipes({
    search,
    tags: selectedTags,
    pageSize,
  })
  const toggleFavoriteMutation = useToggleRecipeFavorite()
  const tagsQuery = useRecipeTags()

  const recipes = recipesQuery.data?.pages.flatMap((page) => page.data) ?? []
  const totalRecipes = recipesQuery.data?.pages[0]?.meta.pagination.total ?? 0
  const hasNextPage = recipesQuery.hasNextPage
  const isFetchingNextPage = recipesQuery.isFetchingNextPage
  const fetchNextPage = recipesQuery.fetchNextPage

  useEffect(() => {
    const sentinelElement = loadMoreRef.current

    if (!sentinelElement) {
      return
    }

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

    return () => {
      observer.disconnect()
    }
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

  const onToggleFavorite = async (recipe: Recipe) => {
    await toggleFavoriteMutation.mutateAsync({
      id: recipe.id,
      isFavorite: !recipe.isFavorite,
    })
  }

  const onExportPdf = async () => {
    try {
      setIsExportingPdf(true)
      setHasExportFailed(false)
      const { exportRecipesToPdf, fetchAllRecipes } =
        await import('@/features/recipes/pdf')
      const allRecipes = await fetchAllRecipes()
      await exportRecipesToPdf(allRecipes)
    } catch (error) {
      console.error('Failed to export recipes to PDF', error)
      setHasExportFailed(true)
    } finally {
      setIsExportingPdf(false)
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-5 sm:px-6 sm:py-8">
      <header>
        <h1 className="font-display text-3xl font-bold">Our recipes</h1>
        {recipesQuery.data ? (
          <p className="text-muted-foreground">
            Dishes we cook at home, {totalRecipes} so far.
          </p>
        ) : null}
      </header>

      <RecipeFilters
        search={search}
        onSearchChange={setSearch}
        tags={tagsQuery.data ?? []}
        selectedTags={selectedTags}
        onToggleTag={toggleTag}
        onClear={clearFilters}
        onExportPdf={onExportPdf}
        isExportingPdf={isExportingPdf}
      />

      {hasExportFailed ? (
        <p role="alert" className="text-sm text-destructive">
          We couldn't export the recipes. Try again.
        </p>
      ) : null}

      {recipesQuery.isLoading ? <RecipeListSkeleton /> : null}

      {recipesQuery.isError ? (
        <div role="alert">
          <EmptyState
            icon={TriangleAlert}
            title="We couldn't fetch the recipes"
            text="Check your connection and try again."
            action={{
              label: 'Try again',
              onClick: () => void recipesQuery.refetch(),
            }}
          />
        </div>
      ) : null}

      {!recipesQuery.isLoading && !recipesQuery.isError ? (
        <>
          <RecipeList
            recipes={recipes}
            canManage={isAuthenticated}
            isFiltered={search !== '' || selectedTags.length > 0}
            onClearFilters={clearFilters}
            onToggleFavorite={onToggleFavorite}
            favoriteLoadingById={
              toggleFavoriteMutation.isPending &&
              toggleFavoriteMutation.variables
                ? { [toggleFavoriteMutation.variables.id]: true }
                : undefined
            }
          />

          {isFetchingNextPage ? (
            <p className="text-center text-muted-foreground">
              Loading more recipes...
            </p>
          ) : null}

          {!hasNextPage && recipes.length > 0 ? (
            <p className="mt-4 text-center text-muted-foreground">
              That&apos;s every recipe, for now.
            </p>
          ) : null}

          <div ref={loadMoreRef} className="h-4" aria-hidden="true" />
        </>
      ) : null}
    </main>
  )
}
