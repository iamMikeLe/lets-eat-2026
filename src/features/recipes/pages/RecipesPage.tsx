import { Link } from 'react-router-dom'

import { RecipeList } from '@/features/recipes/components/RecipeList'

export function RecipesPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-6 py-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">Recipes CRUD SPA</h1>
        <p className="text-sm text-muted-foreground">
          Browse recipes and open one for detail, editing, or deletion.
        </p>
        <Link
          to="/recipes/new"
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Create recipe
        </Link>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Recipes</h2>
        <RecipeList />
      </section>
    </main>
  )
}
