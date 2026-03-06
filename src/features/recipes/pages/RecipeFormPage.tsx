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
  name: z.string().min(3, 'Name must be at least 3 characters'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  tags: z.string().optional(),
  prepTime: z.string().optional(),
  cookTime: z.string().optional(),
  servings: z.string().optional(),
  imageUrl: z.string().url('Enter a valid URL').or(z.literal('')).optional(),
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
      name: '',
      description: '',
      tags: '',
      prepTime: '',
      cookTime: '',
      servings: '',
      imageUrl: '',
    },
  })

  useEffect(() => {
    if (isEditMode && recipeQuery.data) {
      form.reset({
        name: recipeQuery.data.name,
        description: recipeQuery.data.description ?? '',
        tags: recipeQuery.data.tags.join(', '),
        prepTime: recipeQuery.data.prepTime
          ? String(recipeQuery.data.prepTime)
          : '',
        cookTime: recipeQuery.data.cookTime
          ? String(recipeQuery.data.cookTime)
          : '',
        servings: recipeQuery.data.servings
          ? String(recipeQuery.data.servings)
          : '',
        imageUrl: recipeQuery.data.imageUrl ?? '',
      })
    }
  }, [form, isEditMode, recipeQuery.data])

  const onSubmit = async (values: RecipeFormData) => {
    const parseOptionalNumber = (value?: string) => {
      if (!value?.trim()) {
        return undefined
      }

      const nextValue = Number(value)
      return Number.isFinite(nextValue) ? nextValue : undefined
    }

    const payload = {
      name: values.name,
      description: values.description,
      tags: values.tags
        ? values.tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean)
        : [],
      prepTime: parseOptionalNumber(values.prepTime),
      cookTime: parseOptionalNumber(values.cookTime),
      servings: parseOptionalNumber(values.servings),
      imageUrl: values.imageUrl,
    }

    if (isEditMode && recipeId) {
      await updateRecipeMutation.mutateAsync(payload)
      navigate(`/recipes/${recipeId}`)
      return
    }

    const createdRecipe = await createRecipeMutation.mutateAsync(payload)
    navigate(`/recipes/${createdRecipe.id}`)
  }

  if (isEditMode && recipeQuery.isLoading) {
    return (
      <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-muted-foreground">
        Loading...
      </p>
    )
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
          {isEditMode
            ? 'Update recipe details.'
            : 'Add a new recipe to your list.'}
        </p>
      </header>

      <section className="rounded-lg border bg-card p-4 text-card-foreground">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Input placeholder="Meal name" {...form.register('name')} />
            {form.formState.errors.name ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1">
            <Input
              placeholder="Recipe description"
              {...form.register('description')}
            />
            {form.formState.errors.description ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1">
            <Input
              placeholder="Tags (comma separated)"
              {...form.register('tags')}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              type="number"
              min={0}
              placeholder="Prep min"
              {...form.register('prepTime')}
            />
            <Input
              type="number"
              min={0}
              placeholder="Cook min"
              {...form.register('cookTime')}
            />
            <Input
              type="number"
              min={1}
              placeholder="Servings"
              {...form.register('servings')}
            />
          </div>

          <div className="space-y-1">
            <Input placeholder="Image URL" {...form.register('imageUrl')} />
            {form.formState.errors.imageUrl ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.imageUrl.message}
              </p>
            ) : null}
          </div>

          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={
                createRecipeMutation.isPending || updateRecipeMutation.isPending
              }
            >
              {isEditMode ? 'Save changes' : 'Create recipe'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/recipes')}
            >
              Cancel
            </Button>
          </div>
        </form>
      </section>
    </main>
  )
}
