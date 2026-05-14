import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Heart, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'

import type { Place } from '@/features/places/types'

function formatRating(rating?: number): string {
  if (typeof rating !== 'number') return '—'
  return `${rating.toFixed(1)} ★`
}

type PlaceListProps = {
  places: Place[]
  canManage?: boolean
  onToggleFavorite?: (place: Place) => void
  favoriteLoadingById?: Record<string, boolean>
}

export function PlaceList({
  places,
  canManage = false,
  onToggleFavorite,
  favoriteLoadingById,
}: PlaceListProps) {
  if (!places.length) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          No places yet. Add your first one.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {places.map((place) => (
        <Card key={place.id} className="overflow-hidden">
          <div className="aspect-[16/9] w-full bg-muted">
            {place.coverImageUrl ? (
              <img
                src={place.coverImageUrl}
                alt={place.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : null}
          </div>
          <CardHeader className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <CardTitle className="line-clamp-1 text-lg">
                {place.name}
              </CardTitle>
              {canManage ? (
                <button
                  type="button"
                  aria-label={
                    place.isFavorite
                      ? 'Remove from favorites'
                      : 'Add to favorites'
                  }
                  onClick={() => onToggleFavorite?.(place)}
                  disabled={favoriteLoadingById?.[place.id]}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-input"
                >
                  <Heart
                    className={
                      place.isFavorite
                        ? 'text-red-500'
                        : 'text-muted-foreground'
                    }
                    size={16}
                    fill={place.isFavorite ? 'currentColor' : 'none'}
                  />
                </button>
              ) : null}
            </div>
            {place.address ? (
              <p className="line-clamp-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin size={12} />
                {place.address}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-md bg-muted px-2 py-1">
                {formatRating(place.rating)}
              </span>
              {place.priceLevel ? (
                <span className="rounded-md bg-muted px-2 py-1">
                  {'$'.repeat(place.priceLevel)}
                </span>
              ) : null}
              {place.placeMeals.length > 0 ? (
                <span className="rounded-md bg-muted px-2 py-1">
                  {place.placeMeals.length} dish
                  {place.placeMeals.length === 1 ? '' : 'es'}
                </span>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {place.tags.slice(0, 4).map((tag) => (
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
                to={`/places/${place.id}`}
                className="inline-flex h-9 flex-1 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Open
              </Link>
              {canManage ? (
                <Link
                  to={`/places/${place.id}/edit`}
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
