import { Heart, Pencil, Search, UtensilsCrossed } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import type { Recipe } from '@/features/recipes/types'
import { EmptyState } from '@/shared/components/EmptyState'
import { Badge } from '@/shared/components/ui/badge'
import { cn } from '@/shared/lib/utils'

type RecipeListProps = {
  recipes: Recipe[]
  canManage?: boolean
  isFiltered?: boolean
  onClearFilters?: () => void
  onToggleFavorite?: (recipe: Recipe) => void
  favoriteLoadingById?: Record<string, boolean>
}

const gridClasses = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
const actionButtonClasses =
  'inline-flex h-11 w-11 items-center justify-center rounded-full bg-card/90 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50'

export function RecipeListSkeleton() {
  return (
    <div className={gridClasses} aria-busy="true" aria-label="Loading recipes">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="animate-pulse overflow-hidden rounded-2xl border border-border bg-card"
        >
          <div className="aspect-[4/3] w-full bg-muted" />
          <div className="space-y-3 p-4">
            <div className="h-5 w-2/3 rounded bg-muted" />
            <div className="h-5 w-1/3 rounded-full bg-muted" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function RecipeList({
  recipes,
  canManage = false,
  isFiltered = false,
  onClearFilters,
  onToggleFavorite,
  favoriteLoadingById,
}: RecipeListProps) {
  const navigate = useNavigate()

  if (!recipes.length) {
    if (isFiltered) {
      return (
        <EmptyState
          icon={Search}
          title="No matching recipes"
          text="Try a different search or clear the filters."
          action={
            onClearFilters && {
              label: 'Clear filters',
              onClick: onClearFilters,
            }
          }
        />
      )
    }

    return canManage ? (
      <EmptyState
        icon={UtensilsCrossed}
        title="No recipes yet"
        text="Add the first one."
        action={{
          label: 'Add recipe',
          onClick: () => navigate('/recipes/new'),
        }}
      />
    ) : (
      <EmptyState
        icon={UtensilsCrossed}
        title="No recipes yet"
        text="Nothing here so far. Log in to add the first one."
        action={{ label: 'Log in', onClick: () => navigate('/auth') }}
      />
    )
  }

  return (
    <ul className={cn(gridClasses, 'm-0 list-none p-0')}>
      {recipes.map((recipe) => (
        <li
          key={recipe.id}
          className="relative overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-md transition-shadow hover:shadow-lg"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-accent text-accent-foreground">
            {recipe.imageUrl ? (
              <img
                src={recipe.imageUrl}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <UtensilsCrossed size={72} strokeWidth={1.5} aria-hidden />
              </div>
            )}

            {typeof recipe.rating === 'number' && recipe.rating > 0 ? (
              <span className="absolute left-2 top-2 inline-flex items-center rounded-full bg-card/90 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur">
                {recipe.rating.toFixed(1)} ★
              </span>
            ) : null}
          </div>

          {canManage ? (
            <div className="absolute right-2 top-2 z-10 flex gap-1.5">
              <button
                type="button"
                aria-label={
                  recipe.isFavorite
                    ? `Remove ${recipe.name} from favorites`
                    : `Add ${recipe.name} to favorites`
                }
                aria-pressed={Boolean(recipe.isFavorite)}
                onClick={() => onToggleFavorite?.(recipe)}
                disabled={favoriteLoadingById?.[recipe.id]}
                className={cn(
                  actionButtonClasses,
                  recipe.isFavorite && 'text-primary',
                )}
              >
                <Heart
                  size={20}
                  aria-hidden="true"
                  fill={recipe.isFavorite ? 'currentColor' : 'none'}
                />
              </button>
              <Link
                to={`/recipes/${recipe.id}/edit`}
                aria-label={`Edit ${recipe.name}`}
                className={actionButtonClasses}
              >
                <Pencil size={18} aria-hidden="true" />
              </Link>
            </div>
          ) : null}

          <div className="space-y-2 p-4">
            <h3 className="font-display text-xl font-semibold">
              <Link
                to={`/recipes/${recipe.id}`}
                className="line-clamp-2 rounded after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
              >
                {recipe.name}
              </Link>
            </h3>

            {recipe.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {recipe.tags.slice(0, 3).map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
                {recipe.tags.length > 3 ? (
                  <Badge>+{recipe.tags.length - 3}</Badge>
                ) : null}
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}
