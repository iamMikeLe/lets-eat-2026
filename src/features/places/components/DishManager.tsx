import { Pencil, Star, Trash2, UtensilsCrossed } from 'lucide-react'
import { useState } from 'react'

import {
  useCreateDish,
  useDeleteDish,
  useUpdateDish,
} from '@/features/places/hooks'
import type { Dish } from '@/features/places/types'
import { EmptyState } from '@/shared/components/EmptyState'
import { Button } from '@/shared/components/ui/button'

import { DishForm } from './DishForm'

type DishManagerProps = {
  placeId: string
  dishes: Dish[]
}

export function DishManager({ placeId, dishes }: DishManagerProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [editingDishId, setEditingDishId] = useState<string | null>(null)

  const createDishMutation = useCreateDish(placeId)
  const updateDishMutation = useUpdateDish(placeId)
  const deleteDishMutation = useDeleteDish(placeId)

  const [failedDeleteDishId, setFailedDeleteDishId] = useState<string | null>(
    null,
  )

  const onDelete = async (dishId: string) => {
    if (!confirm('Delete this dish?')) return
    setFailedDeleteDishId(null)
    try {
      await deleteDishMutation.mutateAsync(dishId)
    } catch {
      setFailedDeleteDishId(dishId)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Dishes</h2>
        {!isAdding ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setEditingDishId(null)
              setIsAdding(true)
            }}
          >
            Add dish
          </Button>
        ) : null}
      </div>

      {isAdding ? (
        <DishForm
          submitLabel="Add dish"
          isSubmitting={createDishMutation.isPending}
          onCancel={() => setIsAdding(false)}
          onSubmit={async ({ description, rating, imageUrl }) => {
            await createDishMutation.mutateAsync({
              description,
              rating,
              imageUrl: imageUrl ?? null,
              place: placeId,
            })
            setIsAdding(false)
          }}
        />
      ) : null}

      {dishes.length === 0 && !isAdding ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No dishes yet"
          text="Add the dishes you tried here."
        />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {dishes.map((dish) =>
          editingDishId === dish.id ? (
            <DishForm
              key={dish.id}
              initialValues={{
                description: dish.description,
                rating: dish.rating ?? 0,
                imageUrl: dish.imageUrl ?? null,
              }}
              submitLabel="Save"
              isSubmitting={updateDishMutation.isPending}
              onCancel={() => setEditingDishId(null)}
              onSubmit={async ({ description, rating, imageUrl }) => {
                await updateDishMutation.mutateAsync({
                  id: dish.id,
                  payload: {
                    description,
                    rating,
                    imageUrl: imageUrl ?? null,
                  },
                })
                setEditingDishId(null)
              }}
            />
          ) : (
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
              <div className="space-y-2 p-3">
                <p className="font-medium">{dish.description}</p>
                {typeof dish.rating === 'number' ? (
                  <p className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                    <Star size={14} aria-hidden="true" />
                    {dish.rating.toFixed(1)}
                  </p>
                ) : null}
                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5 px-4"
                    aria-label={`Edit ${dish.description}`}
                    onClick={() => {
                      setIsAdding(false)
                      setEditingDishId(dish.id)
                    }}
                  >
                    <Pencil size={14} aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="gap-1.5 px-4"
                    aria-label={`Delete ${dish.description}`}
                    onClick={() => onDelete(dish.id)}
                    disabled={
                      deleteDishMutation.isPending &&
                      deleteDishMutation.variables === dish.id
                    }
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Delete
                  </Button>
                </div>
                {failedDeleteDishId === dish.id ? (
                  <p role="alert" className="text-sm text-destructive">
                    Could not delete this dish. Please try again.
                  </p>
                ) : null}
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  )
}
