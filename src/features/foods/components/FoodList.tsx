import { MapPin, Utensils } from 'lucide-react'
import { Link } from 'react-router-dom'

import type { FoodItem } from '@/features/foods/types'
import { Card, CardContent } from '@/shared/components/ui/card'

type FoodListProps = {
  foods: FoodItem[]
}

export function FoodList({ foods }: FoodListProps) {
  if (!foods.length) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No foods yet. Add dishes to your places.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {foods.map((food) => {
        const placeLocation = [food.placeCity, food.placeCountry]
          .filter(Boolean)
          .join(', ')

        return (
          <Link
            key={food.id}
            to={`/places/${food.placeId}`}
            className="group relative flex flex-col overflow-hidden rounded-xl border border-border/60 bg-card text-card-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-1 hover:ring-primary/30"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
              {food.imageUrl ? (
                <img
                  src={food.imageUrl}
                  alt={food.description}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                  <Utensils size={28} />
                </div>
              )}

              {food.rating ? (
                <div className="absolute left-2 top-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium shadow-sm backdrop-blur">
                    {food.rating.toFixed(1)} ★
                  </span>
                </div>
              ) : null}
            </div>

            <div className="flex flex-1 flex-col gap-2 p-4">
              <h3 className="line-clamp-2 text-sm font-medium tracking-tight">
                {food.description || 'Unnamed dish'}
              </h3>

              <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin size={12} />
                <span className="line-clamp-1">
                  {food.placeName}
                  {placeLocation ? ` · ${placeLocation}` : ''}
                </span>
              </p>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
