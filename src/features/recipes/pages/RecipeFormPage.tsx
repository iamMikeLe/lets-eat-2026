import { zodResolver } from '@hookform/resolvers/zod'
import type { ChangeEvent } from 'react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'

import { deleteMealImageByUrl, uploadMealImage } from '@/features/recipes/api'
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
})

type RecipeFormData = z.infer<typeof recipeSchema>

const TARGET_IMAGE_SIZE_BYTES = 1 * 1024 * 1024 // 1MB
const MAX_IMAGE_WIDTH = 800
const MAX_IMAGE_HEIGHT = 600

async function compressImage(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(objectUrl)

      let { width, height } = img
      const widthRatio = width / MAX_IMAGE_WIDTH
      const heightRatio = height / MAX_IMAGE_HEIGHT
      if (widthRatio > 1 || heightRatio > 1) {
        const scale = Math.max(widthRatio, heightRatio)
        width = Math.round(width / scale)
        height = Math.round(height / scale)
      }

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Canvas not supported'))
        return
      }
      ctx.drawImage(img, 0, 0, width, height)

      // Reduce quality until under target size
      let quality = 0.85
      const tryCompress = () => {
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Compression failed'))
              return
            }
            if (blob.size <= TARGET_IMAGE_SIZE_BYTES || quality <= 0.1) {
              const compressedName = file.name.replace(/\.[^.]+$/, '.jpg')
              resolve(new File([blob], compressedName, { type: 'image/jpeg' }))
            } else {
              quality = Math.max(quality - 0.1, 0.1)
              tryCompress()
            }
          },
          'image/jpeg',
          quality,
        )
      }
      tryCompress()
    }

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Failed to load image'))
    }

    img.src = objectUrl
  })
}

export function RecipeFormPage() {
  const { recipeId } = useParams()
  const isEditMode = Boolean(recipeId)
  const navigate = useNavigate()

  const recipeQuery = useRecipe(recipeId ?? '')
  const createRecipeMutation = useCreateRecipe()
  const updateRecipeMutation = useUpdateRecipe(recipeId ?? '')
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null)
  const [localImagePreviewUrl, setLocalImagePreviewUrl] = useState<string>('')
  const [isImageMarkedForRemoval, setIsImageMarkedForRemoval] = useState(false)
  const [imageUploadError, setImageUploadError] = useState<string | null>(null)
  const [isCompressingImage, setIsCompressingImage] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [uploadProgressPercent, setUploadProgressPercent] = useState(0)

  const form = useForm<RecipeFormData>({
    resolver: zodResolver(recipeSchema),
    defaultValues: {
      name: '',
      description: '',
      tags: '',
      prepTime: '',
      cookTime: '',
      servings: '',
    },
  })

  useEffect(() => {
    return () => {
      if (localImagePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(localImagePreviewUrl)
      }
    }
  }, [localImagePreviewUrl])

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
      })
    }
  }, [form, isEditMode, recipeQuery.data])

  const imagePreviewUrl =
    localImagePreviewUrl ||
    (isImageMarkedForRemoval ? '' : recipeQuery.data?.imageUrl || '')

  const onImageFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setImageUploadError('Please choose an image file (jpg, png, webp, etc).')
      return
    }

    if (localImagePreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(localImagePreviewUrl)
    }

    setImageUploadError(null)
    setIsCompressingImage(true)

    try {
      const compressed = await compressImage(file)
      setSelectedImageFile(compressed)
      setIsImageMarkedForRemoval(false)
      setLocalImagePreviewUrl(URL.createObjectURL(compressed))
    } catch {
      setImageUploadError('Failed to process image. Please try another file.')
    } finally {
      setIsCompressingImage(false)
    }
  }

  const onRemoveImage = () => {
    if (localImagePreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(localImagePreviewUrl)
    }

    setSelectedImageFile(null)
    setLocalImagePreviewUrl('')
    setImageUploadError(null)

    if (recipeQuery.data?.imageUrl) {
      setIsImageMarkedForRemoval(true)
    }
  }

  const onSubmit = async (values: RecipeFormData) => {
    const parseOptionalNumber = (value?: string) => {
      if (!value?.trim()) {
        return undefined
      }

      const nextValue = Number(value)
      return Number.isFinite(nextValue) ? nextValue : undefined
    }

    const currentImageUrl = recipeQuery.data?.imageUrl
    let nextImageUrl: string | null | undefined = isImageMarkedForRemoval
      ? null
      : currentImageUrl

    if (selectedImageFile) {
      setIsUploadingImage(true)
      setUploadProgressPercent(0)
      setImageUploadError(null)

      try {
        nextImageUrl = await uploadMealImage(
          selectedImageFile,
          (progressPercent) => {
            setUploadProgressPercent(progressPercent)
          },
        )
      } catch {
        setImageUploadError('Image upload failed. Please try again.')
        setIsUploadingImage(false)
        return
      }

      setIsUploadingImage(false)
      setUploadProgressPercent(100)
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
      imageUrl: nextImageUrl,
    }

    if (isEditMode && recipeId) {
      await updateRecipeMutation.mutateAsync(payload)

      if (currentImageUrl && currentImageUrl !== nextImageUrl) {
        try {
          await deleteMealImageByUrl(currentImageUrl)
        } catch {
          setImageUploadError(
            'Recipe saved, but old image could not be deleted from Media Library.',
          )
          return
        }
      }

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
            <Input
              type="file"
              accept="image/*"
              disabled={isCompressingImage}
              onChange={onImageFileChange}
            />
            {imageUploadError ? (
              <p className="text-xs text-red-600">{imageUploadError}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Upload a meal photo. The uploaded image URL is saved in this
                meal.
              </p>
            )}
            {(imagePreviewUrl || recipeQuery.data?.imageUrl) &&
            !isUploadingImage &&
            !isCompressingImage ? (
              <Button type="button" variant="outline" onClick={onRemoveImage}>
                Remove image
              </Button>
            ) : null}
            {isImageMarkedForRemoval ? (
              <p className="text-xs text-muted-foreground">
                Image will be removed when you save changes.
              </p>
            ) : null}
            {isCompressingImage ? (
              <p className="text-xs text-muted-foreground">
                Compressing image...
              </p>
            ) : null}
            {isUploadingImage ? (
              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded bg-muted">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${uploadProgressPercent}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Uploading image... {uploadProgressPercent}%
                </p>
              </div>
            ) : null}
            {imagePreviewUrl ? (
              <div className="mt-2 aspect-[16/9] w-full overflow-hidden rounded-md border bg-muted">
                <img
                  src={imagePreviewUrl}
                  alt="Meal preview"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}
          </div>

          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={
                createRecipeMutation.isPending ||
                updateRecipeMutation.isPending ||
                isCompressingImage ||
                isUploadingImage
              }
            >
              {isCompressingImage
                ? 'Compressing image...'
                : isUploadingImage
                  ? 'Uploading image...'
                  : isEditMode
                    ? 'Save changes'
                    : 'Create recipe'}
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
