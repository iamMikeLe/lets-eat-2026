import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { useAuth } from '@/features/auth/useAuth'
import { DishManager } from '@/features/places/components/DishManager'
import { useDeletePlace, usePlace } from '@/features/places/hooks'
import { Button } from '@/shared/components/ui/button'

export function PlaceDetailPage() {
  const { placeId } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const placeQuery = usePlace(placeId ?? '')
  const deletePlaceMutation = useDeletePlace()

  const onDelete = async () => {
    if (!placeId) return
    if (!confirm('Delete this place?')) return
    await deletePlaceMutation.mutateAsync(placeId)
    navigate('/places')
  }

  if (!placeId) {
    return (
      <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-red-600">
        Missing place id.
      </p>
    )
  }

  if (placeQuery.isLoading) {
    return (
      <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-muted-foreground">
        Loading...
      </p>
    )
  }

  if (placeQuery.isError || !placeQuery.data) {
    return (
      <div className="mx-auto mt-10 max-w-3xl space-y-3 px-6">
        <p className="text-sm text-red-600">Place not found.</p>
        <Link to="/places" className="text-sm text-primary underline">
          Back to places
        </Link>
      </div>
    )
  }

  const place = placeQuery.data
  const locationLine =
    place.address || [place.city, place.country].filter(Boolean).join(', ')

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 pb-24 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between">
        <Link
          to="/places"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border/60 bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft size={14} />
          Places
        </Link>

        {isAuthenticated ? (
          <div className="flex items-center gap-2">
            <Link
              to={`/places/${place.id}/edit`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-muted"
            >
              <Pencil size={14} />
              <span className="hidden sm:inline">Edit</span>
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 px-3 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/50"
              onClick={onDelete}
              disabled={deletePlaceMutation.isPending}
              aria-label="Delete place"
            >
              <Trash2 size={14} />
              <span className="hidden sm:inline">
                {deletePlaceMutation.isPending ? 'Deleting...' : 'Delete'}
              </span>
            </Button>
          </div>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card text-card-foreground shadow-sm">
        <div className="relative aspect-[16/9] w-full bg-muted">
          {place.coverImageUrl ? (
            <img
              src={place.coverImageUrl}
              alt={place.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <MapPin size={36} />
            </div>
          )}
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {place.name}
            </h1>
            {locationLine ? (
              <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin size={14} />
                {locationLine}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {place.rating > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-medium">
                <Star size={12} />
                {place.rating.toFixed(1)}
              </span>
            ) : null}
            {place.priceLevel ? (
              <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 font-medium">
                {'$'.repeat(place.priceLevel)}
              </span>
            ) : null}
            {place.visitedAt ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-medium text-muted-foreground">
                <CalendarDays size={12} />
                {place.visitedAt}
              </span>
            ) : null}
          </div>

          {place.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {place.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}

          {place.description ? (
            <div className="space-y-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Our review
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed">
                {place.description}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {isAuthenticated ? (
        <DishManager placeId={place.id} dishes={place.placeMeals} />
      ) : place.placeMeals.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Dishes we tried
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {place.placeMeals.map((dish) => (
              <div
                key={dish.id}
                className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm"
              >
                {dish.imageUrl ? (
                  <div className="aspect-[4/3] w-full bg-muted">
                    <img
                      src={dish.imageUrl}
                      alt={dish.description}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ) : null}
                <div className="space-y-1 p-3">
                  <p className="text-sm font-medium">{dish.description}</p>
                  {typeof dish.rating === 'number' ? (
                    <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Star size={12} />
                      {dish.rating.toFixed(1)}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  )
}
