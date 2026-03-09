import { ChevronDown, Moon, Sun } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '@/features/auth/useAuth'
import {
  useInfiniteRecipes,
  useRecipeTags,
  useToggleRecipeFavorite,
} from '@/features/recipes/hooks'
import { RecipeList } from '@/features/recipes/components/RecipeList'
import type { Recipe } from '@/features/recipes/types'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import {
  applyTheme,
  getPreferredTheme,
  toggleTheme,
  type ThemeMode,
} from '@/shared/theme/theme'

export function RecipesPage() {
  const { isAuthenticated, logout } = useAuth()
  const [theme, setTheme] = useState<ThemeMode>(() => getPreferredTheme())
  const [search, setSearch] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [isTagsExpanded, setIsTagsExpanded] = useState(false)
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
    applyTheme(theme)
  }, [theme])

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

  return (
    <div className="min-h-screen bg-gradient-to-b from-secondary/40 via-background to-background">
      <header className="sticky top-0 z-10 border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className="text-xs text-muted-foreground">Lets Eat</p>
            <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
              Meals
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setTheme((currentTheme) => toggleTheme(currentTheme))
              }
              aria-label={
                theme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </Button>
            {isAuthenticated ? (
              <>
                <Link
                  to="/recipes/new"
                  className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  Add
                </Link>
                <Button type="button" variant="outline" onClick={logout}>
                  Logout
                </Button>
              </>
            ) : (
              <Link
                to="/auth"
                className="inline-flex h-9 items-center justify-center rounded-md border border-input px-4 text-sm font-medium"
              >
                Login
              </Link>
            )}
          </div>
        </div>
        <div className="mx-auto hidden w-full max-w-5xl items-center gap-2 px-4 pb-3 sm:flex sm:px-6">
          <Link
            to="/recipes"
            className="inline-flex h-8 items-center justify-center rounded-md bg-muted px-3 text-xs font-medium"
          >
            Recipes
          </Link>
          <span className="inline-flex h-8 items-center justify-center rounded-md border border-input px-3 text-xs font-medium text-muted-foreground">
            Places (soon)
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 pb-24 sm:px-6 sm:py-8">
        {/*  <section className="rounded-xl border border-primary/20 bg-card p-4 text-card-foreground sm:p-5">
          <h2 className="text-lg font-semibold">
            What appears on each meal card
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Name, image, short description, rating, favorite state, prep/cook
            time, servings, and top tags for quick browse decisions.
          </p>
          {!isAuthenticated ? (
            <p className="mt-2 text-sm text-muted-foreground">
              You are in browse mode. Login to create, edit, delete, and upload
              images.
            </p>
          ) : null}
        </section> */}

        <section className="space-y-3">
          <div className="space-y-3 rounded-xl border border-border/80 bg-card p-4 text-card-foreground">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                }}
                placeholder="Search meals by name or description"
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
                aria-controls="recipes-tags-filter"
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
                <div id="recipes-tags-filter" className="flex flex-wrap gap-2">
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

            {recipesQuery.data ? (
              <p className="text-xs text-muted-foreground">
                {totalRecipes} meals total
              </p>
            ) : null}
          </div>

          {recipesQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading recipes...</p>
          ) : null}

          {recipesQuery.isError ? (
            <p className="text-sm text-red-600">Could not load recipes.</p>
          ) : null}

          {!recipesQuery.isLoading && !recipesQuery.isError ? (
            <>
              <RecipeList
                recipes={recipes}
                canManage={isAuthenticated}
                onToggleFavorite={onToggleFavorite}
                favoriteLoadingById={
                  toggleFavoriteMutation.isPending &&
                  toggleFavoriteMutation.variables
                    ? { [toggleFavoriteMutation.variables.id]: true }
                    : undefined
                }
              />

              {recipesQuery.isFetchingNextPage ? (
                <p className="text-sm text-muted-foreground">
                  Loading more meals...
                </p>
              ) : null}

              {!recipesQuery.hasNextPage && recipes.length > 0 ? (
                <p className="text-sm text-muted-foreground">
                  You reached the end.
                </p>
              ) : null}

              <div ref={loadMoreRef} className="h-4" aria-hidden="true" />
            </>
          ) : null}
        </section>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur sm:hidden">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-2 px-4 py-2">
          <Link
            to="/recipes"
            className="inline-flex h-10 items-center justify-center rounded-md bg-muted text-sm font-medium"
          >
            Recipes
          </Link>
          <span className="inline-flex h-10 items-center justify-center rounded-md border border-input text-sm font-medium text-muted-foreground">
            Places (soon)
          </span>
        </div>
      </nav>
    </div>
  )
}
