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
import { EmptyState } from '@/shared/components/EmptyState'
import { Badge } from '@/shared/components/ui/badge'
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
    return <PlaceNotFound />
  }

  if (placeQuery.isLoading) {
    return (
      <p
        role="status"
        className="mx-auto mt-10 max-w-3xl px-6 text-center text-muted-foreground"
      >
        Getting the place ready...
      </p>
    )
  }

  if (placeQuery.isError || !placeQuery.data) {
    return <PlaceNotFound />
  }

  const place = placeQuery.data
  const locationLine =
    place.address || [place.city, place.country].filter(Boolean).join(', ')

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between">
        <Link
          to="/places"
          className="inline-flex h-11 items-center gap-1.5 rounded-full border border-input bg-card px-4 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Places
        </Link>

        {isAuthenticated ? (
          <div className="flex items-center gap-2">
            <Link
              to={`/places/${place.id}/edit`}
              aria-label="Edit place"
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-input bg-background px-4 text-sm font-semibold hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Pencil size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Edit</span>
            </Link>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="gap-1.5 px-4"
              onClick={onDelete}
              disabled={deletePlaceMutation.isPending}
              aria-label="Delete place"
            >
              <Trash2 size={16} aria-hidden="true" />
              <span className="hidden sm:inline">
                {deletePlaceMutation.isPending ? 'Deleting...' : 'Delete'}
              </span>
            </Button>
          </div>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card text-card-foreground shadow-sm [overflow-wrap:anywhere]">
        <div className="relative aspect-[16/9] w-full bg-accent">
          {place.coverImageUrl ? (
            <img
              src={place.coverImageUrl}
              alt={place.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-accent-foreground">
              <MapPin size={48} aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {place.name}
            </h1>
            {locationLine ? (
              <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin size={14} aria-hidden="true" />
                {locationLine}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {place.rating > 0 ? (
              <Badge className="gap-1">
                <Star size={12} aria-hidden="true" />
                {place.rating.toFixed(1)}
              </Badge>
            ) : null}
            {place.priceLevel ? (
              <Badge>{'$'.repeat(place.priceLevel)}</Badge>
            ) : null}
            {place.visitedAt ? (
              <Badge className="gap-1">
                <CalendarDays size={12} aria-hidden="true" />
                {place.visitedAt}
              </Badge>
            ) : null}
          </div>

          {place.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {place.tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>
          ) : null}

          {place.description ? (
            <div className="space-y-1.5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Our review
              </h2>
              <p className="whitespace-pre-line leading-relaxed">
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
          <h2 className="font-display text-xl font-semibold">
            Dishes we tried
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {place.placeMeals.map((dish) => (
              <div
                key={dish.id}
                className="min-w-0 overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm [overflow-wrap:anywhere]"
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
                  <p className="font-medium">{dish.description}</p>
                  {typeof dish.rating === 'number' ? (
                    <p className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                      <Star size={14} aria-hidden="true" />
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

function PlaceNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-10 sm:px-6">
      <EmptyState
        icon={MapPin}
        title="We couldn't find that place"
        text="It may have been deleted, or the link is wrong."
      />
      <Link
        to="/places"
        className="inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to places
      </Link>
    </div>
  )
}
