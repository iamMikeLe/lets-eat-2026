import { useMemo, useState } from 'react'

import { FoodList } from '@/features/foods/components/FoodList'
import { useFoods } from '@/features/foods/hooks'
import { AppHeader } from '@/shared/components/AppHeader'
import { AppNavBottom } from '@/shared/components/AppNav'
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
    <div className="min-h-screen bg-gradient-to-b from-secondary/40 via-background to-background">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 pb-24 sm:px-6 sm:py-8">
        <section className="space-y-3">
          <div className="space-y-3 rounded-xl border border-border/80 bg-card p-4 text-card-foreground">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search foods by description or place"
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
            <p className="text-sm text-muted-foreground">Loading foods...</p>
          ) : null}

          {foodsQuery.isError ? (
            <p className="text-sm text-red-600">Could not load foods.</p>
          ) : null}

          {!foodsQuery.isLoading && !foodsQuery.isError ? (
            <FoodList foods={filteredFoods} />
          ) : null}
        </section>
      </main>

      <AppNavBottom />
    </div>
  )
}
