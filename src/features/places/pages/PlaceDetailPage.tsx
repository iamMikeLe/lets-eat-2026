import { MapPin } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { useAuth } from '@/features/auth/useAuth'
import { DishManager } from '@/features/places/components/DishManager'
import { useDeletePlace, usePlace } from '@/features/places/hooks'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'

export function PlaceDetailPage() {
  const { placeId } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const placeQuery = usePlace(placeId ?? '')
  const deletePlaceMutation = useDeletePlace()

  const onDelete = async () => {
    if (!placeId) return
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

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <div>
        <Link to="/places" className="text-sm text-primary underline">
          Back to places
        </Link>
      </div>

      {place.coverImageUrl ? (
        <div className="aspect-[16/9] w-full overflow-hidden rounded-lg border bg-muted">
          <img
            src={place.coverImageUrl}
            alt={place.name}
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      <Card>
        <CardHeader className="space-y-2">
          <CardTitle className="text-2xl">{place.name}</CardTitle>
          {place.address ? (
            <p className="inline-flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin size={14} />
              {place.address}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-md bg-muted px-2 py-1">
              {place.rating.toFixed(1)} ★
            </span>
            {place.priceLevel ? (
              <span className="rounded-md bg-muted px-2 py-1">
                {'$'.repeat(place.priceLevel)}
              </span>
            ) : null}
            {place.visitedAt ? (
              <span className="rounded-md bg-muted px-2 py-1">
                Visited {place.visitedAt}
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {place.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-input px-2 py-1 text-xs text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {place.description ? (
            <div className="space-y-1">
              <h2 className="text-sm font-semibold">Our review</h2>
              <p className="whitespace-pre-line text-sm text-muted-foreground">
                {place.description}
              </p>
            </div>
          ) : null}

          {isAuthenticated ? (
            <DishManager placeId={place.id} dishes={place.placeMeals} />
          ) : place.placeMeals.length > 0 ? (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold">Dishes we tried</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {place.placeMeals.map((dish) => (
                  <div
                    key={dish.id}
                    className="overflow-hidden rounded-md border"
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
                        <p className="text-xs text-muted-foreground">
                          {dish.rating.toFixed(1)} ★
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {isAuthenticated ? (
            <div className="flex gap-2 pt-2">
              <Link
                to={`/places/${place.id}/edit`}
                className="inline-flex h-9 items-center justify-center rounded-md border border-input px-4 text-sm font-medium"
              >
                Edit
              </Link>
              <Button
                type="button"
                variant="outline"
                onClick={onDelete}
                disabled={deletePlaceMutation.isPending}
              >
                {deletePlaceMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </main>
  )
}
