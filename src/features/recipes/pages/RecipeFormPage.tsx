import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'

import {
  useCreateRecipe,
  useRecipe,
  useUpdateRecipe,
} from '@/features/recipes/hooks'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

const recipeSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
})

type RecipeFormData = z.infer<typeof recipeSchema>

export function RecipeFormPage() {
  const { recipeId } = useParams()
  const isEditMode = Boolean(recipeId)
  const navigate = useNavigate()

  const recipeQuery = useRecipe(recipeId ?? '')
  const createRecipeMutation = useCreateRecipe()
  const updateRecipeMutation = useUpdateRecipe(recipeId ?? '')

  const form = useForm<RecipeFormData>({
    resolver: zodResolver(recipeSchema),
    defaultValues: {
      title: '',
      description: '',
    },
  })

  useEffect(() => {
    if (isEditMode && recipeQuery.data) {
      form.reset({
        title: recipeQuery.data.title,
        description: recipeQuery.data.description,
      })
    }
  }, [form, isEditMode, recipeQuery.data])

  const onSubmit = async (values: RecipeFormData) => {
    if (isEditMode && recipeId) {
      await updateRecipeMutation.mutateAsync(values)
      navigate(`/recipes/${recipeId}`)
      return
    }

    const createdRecipe = await createRecipeMutation.mutateAsync(values)
    navigate(`/recipes/${createdRecipe.id}`)
  }

  if (isEditMode && recipeQuery.isLoading) {
    return <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-muted-foreground">Loading...</p>
  }

  if (isEditMode && recipeQuery.isError) {
    return (
      <div className="mx-auto mt-10 max-w-3xl space-y-3 px-6">
        <p className="text-sm text-red-600">Could not load recipe.</p>
        <Link to="/recipes" className="text-sm text-primary underline">
          Back to recipes
        </Link>
      </div>
    )
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">
          {isEditMode ? 'Edit recipe' : 'Create recipe'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isEditMode ? 'Update recipe details.' : 'Add a new recipe to your list.'}
        </p>
      </header>

      <section className="rounded-lg border bg-card p-4 text-card-foreground">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Input placeholder="Recipe title" {...form.register('title')} />
            {form.formState.errors.title ? (
              <p className="text-xs text-red-600">{form.formState.errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-1">
            <Input placeholder="Recipe description" {...form.register('description')} />
            {form.formState.errors.description ? (
              <p className="text-xs text-red-600">{form.formState.errors.description.message}</p>
            ) : null}
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={createRecipeMutation.isPending || updateRecipeMutation.isPending}>
              {isEditMode ? 'Save changes' : 'Create recipe'}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/recipes')}>
              Cancel
            </Button>
          </div>
        </form>
      </section>
    </main>
  )
}
