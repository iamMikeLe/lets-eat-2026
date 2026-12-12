import { Heart, MapPin, Pencil, Utensils } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import type { Place } from '@/features/places/types'
import { EmptyState } from '@/shared/components/EmptyState'
import { Badge } from '@/shared/components/ui/badge'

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
  const navigate = useNavigate()

  if (!places.length) {
    return canManage ? (
      <EmptyState
        icon={MapPin}
        title="No places yet"
        text="Save the first spot you want to remember."
        action={{
          label: 'Add a place',
          onClick: () => navigate('/places/new'),
        }}
      />
    ) : (
      <EmptyState
        icon={MapPin}
        title="No places to show yet"
        text="Places will show up here once they are added."
      />
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {places.map((place) => {
        const locationLine =
          place.address ||
          [place.city, place.country].filter(Boolean).join(', ')

        return (
          <Link
            key={place.id}
            to={`/places/${place.id}`}
            className="group relative flex flex-col overflow-hidden rounded-xl border border-border/60 bg-card text-card-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-1 hover:ring-primary/30"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
              {place.coverImageUrl ? (
                <img
                  src={place.coverImageUrl}
                  alt={place.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                  <MapPin size={28} />
                </div>
              )}

              <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
                {place.rating > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium shadow-sm backdrop-blur">
                    {place.rating.toFixed(1)} ★
                  </span>
                ) : null}
                {place.priceLevel ? (
                  <span className="inline-flex items-center rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium shadow-sm backdrop-blur">
                    {'$'.repeat(place.priceLevel)}
                  </span>
                ) : null}
              </div>

              {canManage ? (
                <div className="absolute right-2 top-2 flex gap-1.5">
                  <button
                    type="button"
                    aria-label={
                      place.isFavorite
                        ? 'Remove from favorites'
                        : 'Add to favorites'
                    }
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      onToggleFavorite?.(place)
                    }}
                    disabled={favoriteLoadingById?.[place.id]}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-background/90 shadow-sm backdrop-blur transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <Heart
                      className={
                        place.isFavorite
                          ? 'text-primary'
                          : 'text-muted-foreground'
                      }
                      size={18}
                      fill={place.isFavorite ? 'currentColor' : 'none'}
                    />
                  </button>
                  <Link
                    to={`/places/${place.id}/edit`}
                    aria-label="Edit place"
                    onClick={(event) => event.stopPropagation()}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-background/90 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <Pencil size={16} />
                  </Link>
                </div>
              ) : null}
            </div>

            <div className="flex flex-1 flex-col gap-2 p-4">
              <h3 className="line-clamp-1 text-base font-semibold tracking-tight">
                {place.name}
              </h3>

              {locationLine ? (
                <p className="line-clamp-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin size={12} />
                  {locationLine}
                </p>
              ) : null}

              {place.placeMeals.length > 0 ? (
                <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Utensils size={12} />
                  {place.placeMeals.length} dish
                  {place.placeMeals.length === 1 ? '' : 'es'}
                </p>
              ) : null}

              {place.tags.length > 0 ? (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {place.tags.slice(0, 3).map((tag) => (
                    <Badge key={tag}>{tag}</Badge>
                  ))}
                  {place.tags.length > 3 ? (
                    <Badge>+{place.tags.length - 3}</Badge>
                  ) : null}
                </div>
              ) : null}
            </div>
          </Link>
        )
      })}
    </div>
  )
}
