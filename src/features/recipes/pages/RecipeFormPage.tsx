import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'

import { describeField } from '@/features/recipes/components/describeField'
import { RecipeFormActions } from '@/features/recipes/components/RecipeFormActions'
import { RecipeFormField } from '@/features/recipes/components/RecipeFormField'
import { RecipeImageField } from '@/features/recipes/components/RecipeImageField'
import { useRecipeImageField } from '@/features/recipes/components/useRecipeImageField'
import {
  useCreateRecipe,
  useRecipe,
  useUpdateRecipe,
} from '@/features/recipes/hooks'
import { useDraftAutosave, useFormDraft } from '@/shared/forms/useFormDraft'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'

const recipeSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters'),
  description: z.string().optional(),
  tags: z.string().optional(),
  prepTime: z.string().optional(),
  cookTime: z.string().optional(),
  servings: z.string().optional(),
})

type RecipeFormData = z.infer<typeof recipeSchema>

// A draft may be unfinished, so it is only checked for shape, not for the form's rules.
const recipeDraftSchema = recipeSchema.extend({ name: z.string() })

export function RecipeFormPage() {
  const { recipeId } = useParams()
  const isEditMode = Boolean(recipeId)
  const navigate = useNavigate()

  const recipeQuery = useRecipe(recipeId ?? '')
  const createRecipeMutation = useCreateRecipe()
  const updateRecipeMutation = useUpdateRecipe(recipeId ?? '')
  const image = useRecipeImageField(recipeQuery.data?.imageUrl)
  const { draft, notice, submitError, submitGuarded, saveDraft, clearDraft } =
    useFormDraft(recipeDraftSchema)

  const form = useForm<RecipeFormData>({
    resolver: zodResolver(recipeSchema),
    defaultValues: draft ?? {
      name: '',
      description: '',
      tags: '',
      prepTime: '',
      cookTime: '',
      servings: '',
    },
  })

  useDraftAutosave(form, saveDraft, clearDraft, image.hasSelectedImage)

  useEffect(() => {
    if (isEditMode && recipeQuery.data) {
      form.reset(
        draft ?? {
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
        },
      )
    }
  }, [draft, form, isEditMode, recipeQuery.data])

  const saveRecipe = async (values: RecipeFormData) => {
    const parseOptionalNumber = (value?: string) => {
      if (!value?.trim()) {
        return null
      }

      const nextValue = Number(value)
      return Number.isFinite(nextValue) ? nextValue : null
    }

    const currentImageUrl = recipeQuery.data?.imageUrl
    const nextImageUrl = await image.resolveImageUrl()

    if (nextImageUrl === false) return

    const payload = {
      name: values.name,
      description: values.description?.trim() ? values.description : null,
      tags: values.tags
        ? values.tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean)
        : [],
      prepTime: parseOptionalNumber(values.prepTime),
      cookTime: parseOptionalNumber(values.cookTime),
      servings: parseOptionalNumber(values.servings),
      imageUrl: nextImageUrl,
    }

    if (isEditMode && recipeId) {
      await updateRecipeMutation.mutateAsync(payload)
      clearDraft()

      if (currentImageUrl && currentImageUrl !== nextImageUrl) {
        const wasDeleted = await image.deleteReplacedImage(currentImageUrl)

        if (!wasDeleted) return
      }

      navigate(`/recipes/${recipeId}`)
      return
    }

    const createdRecipe = await createRecipeMutation.mutateAsync(payload)
    clearDraft()
    navigate(`/recipes/${createdRecipe.id}`)
  }

  const onSubmit = (values: RecipeFormData) =>
    submitGuarded(values, image.hasSelectedImage, () => saveRecipe(values))

  const cancel = () => {
    clearDraft()
    navigate('/recipes')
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
        <p className="text-sm text-destructive">Could not load recipe.</p>
        <Link to="/recipes" className="text-sm text-primary underline">
          Back to recipes
        </Link>
      </div>
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pb-28 pt-8 sm:px-6 sm:pb-10 sm:pt-10">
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

      {notice ? (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      ) : null}

      <section className="rounded-lg border bg-card p-4 sm:p-6 text-card-foreground">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <RecipeFormField
            id="recipe-name"
            label="Name"
            error={form.formState.errors.name?.message}
          >
            <Input
              id="recipe-name"
              {...describeField('recipe-name', form.formState.errors.name)}
              {...form.register('name')}
            />
          </RecipeFormField>

          <RecipeFormField
            id="recipe-description"
            label="Description"
            error={form.formState.errors.description?.message}
          >
            <Textarea
              id="recipe-description"
              {...describeField(
                'recipe-description',
                form.formState.errors.description,
              )}
              {...form.register('description')}
            />
          </RecipeFormField>

          <RecipeFormField
            id="recipe-tags"
            label="Tags"
            hint="Separate tags with commas."
          >
            <Input id="recipe-tags" {...form.register('tags')} />
          </RecipeFormField>

          <div className="grid gap-4 sm:grid-cols-3">
            <RecipeFormField id="recipe-prep-time" label="Prep time (min)">
              <Input
                id="recipe-prep-time"
                type="number"
                min={0}
                inputMode="numeric"
                {...form.register('prepTime')}
              />
            </RecipeFormField>
            <RecipeFormField id="recipe-cook-time" label="Cook time (min)">
              <Input
                id="recipe-cook-time"
                type="number"
                min={0}
                inputMode="numeric"
                {...form.register('cookTime')}
              />
            </RecipeFormField>
            <RecipeFormField id="recipe-servings" label="Servings">
              <Input
                id="recipe-servings"
                type="number"
                min={1}
                inputMode="numeric"
                {...form.register('servings')}
              />
            </RecipeFormField>
          </div>

          <RecipeImageField
            image={image}
            savedImageUrl={recipeQuery.data?.imageUrl}
          />

          {submitError ? (
            <p role="alert" className="text-sm text-destructive">
              {submitError}
            </p>
          ) : null}

          <RecipeFormActions
            submitLabel={
              image.isCompressingImage
                ? 'Compressing image...'
                : image.isUploadingImage
                  ? 'Uploading image...'
                  : isEditMode
                    ? 'Save changes'
                    : 'Create recipe'
            }
            isSubmitDisabled={
              createRecipeMutation.isPending ||
              updateRecipeMutation.isPending ||
              image.isCompressingImage ||
              image.isUploadingImage
            }
            onCancel={cancel}
          />
        </form>
      </section>
    </main>
  )
}
