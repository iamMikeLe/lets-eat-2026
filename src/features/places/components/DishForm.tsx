import { zodResolver } from '@hookform/resolvers/zod'
import type { ChangeEvent } from 'react'
import { useEffect, useId, useState } from 'react'
import { useForm } from 'react-hook-form'

import { dishSchema, type DishFormData } from '@/features/places/dishForm'

import {
  useDeletePlaceImage,
  useUploadPlaceImage,
} from '@/features/places/hooks'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { compressImage } from '@/shared/lib/compressImage'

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
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(
    initialValues?.imageUrl ?? null,
  )
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string>('')
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [isCompressing, setIsCompressing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [progressPercent, setProgressPercent] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const baseId = useId()
  const nameId = `${baseId}-name`
  const ratingId = `${baseId}-rating`
  const photoId = `${baseId}-photo`
  const errorId = `${baseId}-error`
  const uploadImageMutation = useUploadPlaceImage()
  const deleteImageMutation = useDeletePlaceImage()

  useEffect(() => {
    return () => {
      if (localPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(localPreviewUrl)
      }
    }
  }, [localPreviewUrl])

  const previewUrl = localPreviewUrl || existingImageUrl || ''

  const onFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    if (localPreviewUrl.startsWith('blob:'))
      URL.revokeObjectURL(localPreviewUrl)

    setError(null)
    setIsCompressing(true)
    try {
      const compressed = await compressImage(file)
      setPendingFile(compressed)
      setLocalPreviewUrl(URL.createObjectURL(compressed))
    } catch {
      setError('Failed to process image.')
    } finally {
      setIsCompressing(false)
    }
  }

  const onRemoveImage = () => {
    if (localPreviewUrl.startsWith('blob:'))
      URL.revokeObjectURL(localPreviewUrl)
    setPendingFile(null)
    setLocalPreviewUrl('')
    setExistingImageUrl(null)
  }

  const onFormSubmit = form.handleSubmit(async (values) => {
    setError(null)

    let nextImageUrl: string | null = existingImageUrl
    const previousImageUrl = initialValues?.imageUrl ?? null

    if (pendingFile) {
      setIsUploading(true)
      setProgressPercent(0)
      try {
        nextImageUrl = await uploadImageMutation.mutateAsync({
          file: pendingFile,
          onProgress: setProgressPercent,
        })
      } catch {
        setError('Image upload failed.')
        setIsUploading(false)
        return
      }
      setIsUploading(false)
    }

    try {
      await onSubmit({
        description: values.description,
        rating: Number(values.rating),
        imageUrl: nextImageUrl,
      })
    } catch {
      setError('Could not save the dish. Please try again.')
      // The file uploaded for this save would be left with nothing pointing to it.
      if (pendingFile && nextImageUrl) {
        try {
          await deleteImageMutation.mutateAsync(nextImageUrl)
        } catch {
          // non-fatal
        }
      }
      return
    }

    if (previousImageUrl && previousImageUrl !== nextImageUrl) {
      try {
        await deleteImageMutation.mutateAsync(previousImageUrl)
      } catch {
        // non-fatal
      }
    }
  })

  // One message at a time: an upload or save error wins over field errors.
  const shownError =
    error ?? errors.description?.message ?? errors.rating?.message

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
          disabled={isCompressing}
          className="py-2 file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-semibold"
          onChange={onFileChange}
        />
      </div>
      {previewUrl ? (
        <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-border/60 bg-muted">
          <img
            src={previewUrl}
            alt="Dish preview"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
      {previewUrl && !isUploading && !isCompressing ? (
        <Button type="button" variant="outline" onClick={onRemoveImage}>
          Remove image
        </Button>
      ) : null}
      {isCompressing ? (
        <p role="status" className="text-sm text-muted-foreground">
          Compressing image...
        </p>
      ) : null}
      {isUploading ? (
        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            Uploading... {progressPercent}%
          </p>
        </div>
      ) : null}
      {shownError ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {shownError}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          disabled={isSubmitting || isCompressing || isUploading}
        >
          {isUploading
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
