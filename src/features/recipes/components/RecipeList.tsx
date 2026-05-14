import { Clock, Heart, Pencil, Users, UtensilsCrossed } from 'lucide-react'
import { Link } from 'react-router-dom'

import type { Recipe } from '@/features/recipes/types'
import { Card, CardContent } from '@/shared/components/ui/card'

function formatMinutes(minutes?: number): string {
  if (!minutes) return '—'
  return `${minutes}m`
}

type RecipeListProps = {
  recipes: Recipe[]
  canManage?: boolean
  onToggleFavorite?: (recipe: Recipe) => void
  favoriteLoadingById?: Record<string, boolean>
}

export function RecipeList({
  recipes,
  canManage = false,
  onToggleFavorite,
  favoriteLoadingById,
}: RecipeListProps) {
  if (!recipes.length) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No recipes yet. Create your first one.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {recipes.map((recipe) => (
        <Link
          key={recipe.id}
          to={`/recipes/${recipe.id}`}
          className="group relative flex flex-col overflow-hidden rounded-xl border border-border/60 bg-card text-card-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-1 hover:ring-primary/30"
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
            {recipe.imageUrl ? (
              <img
                src={recipe.imageUrl}
                alt={recipe.name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                <UtensilsCrossed size={28} />
              </div>
            )}

            {typeof recipe.rating === 'number' && recipe.rating > 0 ? (
              <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium shadow-sm backdrop-blur">
                {recipe.rating.toFixed(1)} ★
              </span>
            ) : null}

            {canManage ? (
              <div className="absolute right-2 top-2 flex gap-1.5">
                <button
                  type="button"
                  aria-label={
                    recipe.isFavorite
                      ? 'Remove from favorites'
                      : 'Add to favorites'
                  }
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    onToggleFavorite?.(recipe)
                  }}
                  disabled={favoriteLoadingById?.[recipe.id]}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/90 shadow-sm backdrop-blur transition-colors hover:bg-background"
                >
                  <Heart
                    className={
                      recipe.isFavorite
                        ? 'text-red-500'
                        : 'text-muted-foreground'
                    }
                    size={15}
                    fill={recipe.isFavorite ? 'currentColor' : 'none'}
                  />
                </button>
                <Link
                  to={`/recipes/${recipe.id}/edit`}
                  aria-label="Edit recipe"
                  onClick={(event) => event.stopPropagation()}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/90 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:bg-background hover:text-foreground"
                >
                  <Pencil size={14} />
                </Link>
              </div>
            ) : null}
          </div>

          <div className="flex flex-1 flex-col gap-3 p-4">
            <h3 className="line-clamp-1 text-base font-semibold tracking-tight">
              {recipe.name}
            </h3>

            {recipe.description ? (
              <p className="line-clamp-2 text-xs text-muted-foreground">
                {recipe.description}
              </p>
            ) : null}

            <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> {formatMinutes(recipe.prepTime)} prep
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> {formatMinutes(recipe.cookTime)} cook
              </span>
              <span className="inline-flex items-center gap-1">
                <Users size={12} /> {recipe.servings ?? '—'}
              </span>
            </div>

            {recipe.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {recipe.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
                {recipe.tags.length > 3 ? (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    +{recipe.tags.length - 3}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        </Link>
      ))}
    </div>
  )
}
