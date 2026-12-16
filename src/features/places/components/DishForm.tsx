import { zodResolver } from '@hookform/resolvers/zod'
import { useId } from 'react'
import { useForm } from 'react-hook-form'

import { dishSchema, type DishFormData } from '@/features/places/dishForm'

import { useDishImageField } from '@/features/places/components/useDishImageField'
import { LazyPhotoCropDialog } from '@/shared/components/LazyPhotoCropDialog'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { FOOD_PHOTO_FRAME } from '@/shared/lib/compressImage'

export type DishFormValues = {
  description: string
  rating: number
  imageUrl?: string | null
}

type DishFormProps = {
  initialValues?: DishFormValues
  submitLabel: string
  isSubmitting: boolean
  onCancel: () => void
  onSubmit: (values: DishFormValues) => Promise<void> | void
}

export function DishForm({
  initialValues,
  submitLabel,
  isSubmitting,
  onCancel,
  onSubmit,
}: DishFormProps) {
  const form = useForm<DishFormData>({
    resolver: zodResolver(dishSchema),
    defaultValues: {
      description: initialValues?.description ?? '',
      rating: initialValues?.rating?.toString() ?? '',
    },
  })
  const { errors } = form.formState
  const image = useDishImageField(initialValues?.imageUrl ?? null)
  const baseId = useId()
  const nameId = `${baseId}-name`
  const ratingId = `${baseId}-rating`
  const photoId = `${baseId}-photo`
  const errorId = `${baseId}-error`

  const onFormSubmit = form.handleSubmit(async (values) => {
    image.setError(null)

    const nextImageUrl = await image.resolveImageUrl()
    if (nextImageUrl === false) return
    const previousImageUrl = initialValues?.imageUrl ?? null

    try {
      await onSubmit({
        description: values.description,
        rating: Number(values.rating),
        imageUrl: nextImageUrl,
      })
    } catch {
      image.setError('Could not save the dish. Please try again.')
      // The file uploaded for this save would be left with nothing pointing to it.
      if (image.hasPendingFile && nextImageUrl) {
        await image.discardImage(nextImageUrl)
      }
      return
    }

    if (previousImageUrl && previousImageUrl !== nextImageUrl) {
      await image.discardImage(previousImageUrl)
    }
  })

  // One message at a time: an upload or save error wins over field errors.
  const shownError =
    image.error ?? errors.description?.message ?? errors.rating?.message

  return (
    <form
      onSubmit={onFormSubmit}
      noValidate
      className="space-y-4 rounded-2xl border border-border/60 bg-card p-4 text-card-foreground shadow-sm sm:col-span-2"
    >
      <div className="space-y-1.5">
        <label htmlFor={nameId} className="text-sm font-semibold">
          Dish name
        </label>
        <Input
          id={nameId}
          placeholder="What did you eat?"
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? errorId : undefined}
          {...form.register('description')}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor={ratingId} className="text-sm font-semibold">
          Rating (1-5)
        </label>
        <Input
          id={ratingId}
          type="number"
          step="0.1"
          min={1}
          max={5}
          aria-invalid={Boolean(errors.rating)}
          aria-describedby={errors.rating ? errorId : undefined}
          {...form.register('rating')}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor={photoId} className="text-sm font-semibold">
          Photo
        </label>
        <Input
          id={photoId}
          type="file"
          accept="image/*"
          disabled={image.isCompressing}
          className="py-2 file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-semibold"
          onChange={image.onFileChange}
        />
      </div>
      {image.previewUrl ? (
        <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-border/60 bg-muted">
          <img
            src={image.previewUrl}
            alt="Dish preview"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
      {image.previewUrl && !image.isUploading && !image.isCompressing ? (
        <Button type="button" variant="outline" onClick={image.onRemoveImage}>
          Remove image
        </Button>
      ) : null}
      {image.isCompressing ? (
        <p role="status" className="text-sm text-muted-foreground">
          Compressing image...
        </p>
      ) : null}
      {image.isUploading ? (
        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${image.progressPercent}%` }}
            />
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            Uploading... {image.progressPercent}%
          </p>
        </div>
      ) : null}
      {shownError ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {shownError}
        </p>
      ) : null}
      {image.cropSourceFile ? (
        <LazyPhotoCropDialog
          file={image.cropSourceFile}
          frame={FOOD_PHOTO_FRAME}
          onApply={image.onCropApply}
          onCancel={image.onCropCancel}
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          disabled={isSubmitting || image.isCompressing || image.isUploading}
        >
          {image.isUploading
            ? 'Uploading...'
            : isSubmitting
              ? 'Saving...'
              : submitLabel}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
