import { Link } from 'react-router-dom'

import { RecipeList } from '@/features/recipes/components/RecipeList'

export function RecipesPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className="text-xs text-muted-foreground">Lets Eat</p>
            <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
              Meal Explorer
            </h1>
          </div>
          <Link
            to="/recipes/new"
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            New Meal
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-4 pb-3 sm:px-6">
          <Link
            to="/recipes"
            className="inline-flex h-8 items-center justify-center rounded-md bg-muted px-3 text-xs font-medium"
          >
            Recipes
          </Link>
          <span className="inline-flex h-8 items-center justify-center rounded-md border border-input px-3 text-xs font-medium text-muted-foreground">
            Places (soon)
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 pb-24 sm:px-6 sm:py-8">
        <section className="rounded-xl border bg-card p-4 text-card-foreground sm:p-5">
          <h2 className="text-lg font-semibold">
            What appears on each meal card
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Name, image, short description, rating, favorite state, prep/cook
            time, servings, and top tags for quick browse decisions.
          </p>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-semibold">Recipes</h3>
          <RecipeList />
        </section>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur sm:hidden">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-2 px-4 py-2">
          <Link
            to="/recipes"
            className="inline-flex h-10 items-center justify-center rounded-md bg-muted text-sm font-medium"
          >
            Recipes
          </Link>
          <span className="inline-flex h-10 items-center justify-center rounded-md border border-input text-sm font-medium text-muted-foreground">
            Places
          </span>
        </div>
      </nav>
    </div>
  )
}
