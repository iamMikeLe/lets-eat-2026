import { useState } from 'react'

import {
  useCreateDish,
  useDeleteDish,
  useUpdateDish,
} from '@/features/places/hooks'
import type { Dish } from '@/features/places/types'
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

  const onDelete = async (dishId: string) => {
    if (!confirm('Delete this dish?')) return
    await deleteDishMutation.mutateAsync(dishId)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Manage dishes</h2>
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
        <p className="text-xs text-muted-foreground">No dishes yet.</p>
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
            <div key={dish.id} className="overflow-hidden rounded-md border">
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
                <p className="text-sm font-medium">{dish.description}</p>
                {typeof dish.rating === 'number' ? (
                  <p className="text-xs text-muted-foreground">
                    {dish.rating.toFixed(1)} ★
                  </p>
                ) : null}
                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsAdding(false)
                      setEditingDishId(dish.id)
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onDelete(dish.id)}
                    disabled={
                      deleteDishMutation.isPending &&
                      deleteDishMutation.variables === dish.id
                    }
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  )
}
