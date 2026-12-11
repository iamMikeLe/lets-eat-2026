import { useMemo, useState } from 'react'

import { FoodList } from '@/features/foods/components/FoodList'
import { useFoods } from '@/features/foods/hooks'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

export function FoodsPage() {
  const [search, setSearch] = useState('')
  const foodsQuery = useFoods()

  const filteredFoods = useMemo(() => {
    const all = foodsQuery.data ?? []
    const query = search.trim().toLowerCase()
    if (!query) return all

    return all.filter((food) => {
      const haystack = [
        food.description,
        food.placeName,
        food.placeCity,
        food.placeCountry,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(query)
    })
  }, [foodsQuery.data, search])

  const totalFoods = foodsQuery.data?.length ?? 0

  return (
    <>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <section className="space-y-3">
          <div className="space-y-3 rounded-xl border border-border/80 bg-card p-4 text-card-foreground">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search foods by description or place"
                aria-label="Search foods"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setSearch('')}
              >
                Clear
              </Button>
            </div>

            {foodsQuery.data ? (
              <p className="text-xs text-muted-foreground">
                {totalFoods} food{totalFoods === 1 ? '' : 's'} total
              </p>
            ) : null}
          </div>

          {foodsQuery.isLoading ? (
            <p role="status" className="text-sm text-muted-foreground">
              Loading foods...
            </p>
          ) : null}

          {foodsQuery.isError ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-3 rounded-lg border border-destructive/40 bg-card p-4 sm:flex-row sm:items-center"
            >
              <p className="flex-1 text-sm font-medium text-destructive">
                Could not load foods.
              </p>
              <Button
                variant="outline"
                onClick={() => void foodsQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : null}

          {!foodsQuery.isLoading && !foodsQuery.isError ? (
            <FoodList foods={filteredFoods} />
          ) : null}
        </section>
      </main>
    </>
  )
}
