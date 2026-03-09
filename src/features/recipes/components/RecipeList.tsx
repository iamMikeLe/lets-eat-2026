import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'

import type { Recipe } from '@/features/recipes/types'

function formatMinutes(minutes?: number): string {
  if (!minutes) {
    return '—'
  }

  return `${minutes} min`
}

function formatRating(rating?: number): string {
  if (typeof rating !== 'number') {
    return '—'
  }

  return `${rating.toFixed(1)} ★`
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
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          No recipes yet. Create your first one.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {recipes.map((recipe) => (
        <Card key={recipe.id} className="overflow-hidden">
          <div className="aspect-[16/9] w-full bg-muted">
            {recipe.imageUrl ? (
              <img
                src={recipe.imageUrl}
                alt={recipe.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : null}
          </div>
          <CardHeader className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <CardTitle className="line-clamp-1 text-lg">
                {recipe.name}
              </CardTitle>
              {canManage ? (
                <button
                  type="button"
                  aria-label={
                    recipe.isFavorite
                      ? 'Remove from favorites'
                      : 'Add to favorites'
                  }
                  onClick={() => onToggleFavorite?.(recipe)}
                  disabled={favoriteLoadingById?.[recipe.id]}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-input"
                >
                  <Heart
                    className={recipe.isFavorite ? 'text-red-500' : 'text-muted-foreground'}
                    size={16}
                    fill={recipe.isFavorite ? 'currentColor' : 'none'}
                  />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-md bg-muted px-2 py-1">
                {formatRating(recipe.rating)}
              </span>
              <span className="rounded-md bg-muted px-2 py-1">
                Prep {formatMinutes(recipe.prepTime)}
              </span>
              <span className="rounded-md bg-muted px-2 py-1">
                Cook {formatMinutes(recipe.cookTime)}
              </span>
              <span className="rounded-md bg-muted px-2 py-1">
                Serves {recipe.servings ?? '—'}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {recipe.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-input px-2 py-1 text-xs text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Link
                to={`/recipes/${recipe.id}`}
                className="inline-flex h-9 flex-1 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Open
              </Link>
              {canManage ? (
                <Link
                  to={`/recipes/${recipe.id}/edit`}
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-md border border-input px-4 text-sm font-medium"
                >
                  Edit
                </Link>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
