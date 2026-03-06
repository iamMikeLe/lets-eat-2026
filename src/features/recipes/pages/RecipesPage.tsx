import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { RecipeList } from '@/features/recipes/components/RecipeList'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

const createRecipeSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
})

type CreateRecipeFormData = z.infer<typeof createRecipeSchema>

export function RecipesPage() {
  const [draftTitle, setDraftTitle] = useState<string>('')

  const form = useForm<CreateRecipeFormData>({
    resolver: zodResolver(createRecipeSchema),
    defaultValues: {
      title: '',
    },
  })

  const onSubmit = (values: CreateRecipeFormData) => {
    setDraftTitle(values.title)
    form.reset()
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Recipes CRUD SPA</h1>
        <p className="text-sm text-muted-foreground">
          Base skeleton is ready with Router, TanStack Query, React Hook Form, and Zod.
        </p>
      </header>

      <section className="rounded-lg border bg-card p-4 text-card-foreground">
        <h2 className="mb-3 text-lg font-semibold">Create recipe (form wiring check)</h2>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <Input placeholder="Recipe title" {...form.register('title')} />
            {form.formState.errors.title ? (
              <p className="mt-1 text-xs text-red-600">{form.formState.errors.title.message}</p>
            ) : null}
          </div>
          <Button type="submit">Save draft</Button>
        </form>
        {draftTitle ? (
          <p className="mt-3 text-sm text-muted-foreground">Latest draft: {draftTitle}</p>
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Recipe list (query wiring check)</h2>
        <RecipeList />
      </section>
    </main>
  )
}
