import type { ChangeEvent, FormEvent } from 'react'
import { useEffect, useId, useState } from 'react'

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
  const [description, setDescription] = useState(
    initialValues?.description ?? '',
  )
  const [rating, setRating] = useState(initialValues?.rating?.toString() ?? '')
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(
    initialValues?.imageUrl ?? null,
  )
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string>('')
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [isCompressing, setIsCompressing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [progressPercent, setProgressPercent] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [invalidField, setInvalidField] = useState<
    'description' | 'rating' | null
  >(null)
  const errorId = useId()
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

  const onFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setInvalidField(null)

    if (description.trim().length === 0) {
      setError('Dish name is required.')
      setInvalidField('description')
      return
    }
    const ratingValue = Number(rating)
    if (!Number.isFinite(ratingValue) || ratingValue < 1 || ratingValue > 5) {
      setError('Rating must be between 1 and 5.')
      setInvalidField('rating')
      return
    }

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

    await onSubmit({
      description: description.trim(),
      rating: ratingValue,
      imageUrl: nextImageUrl,
    })

    if (previousImageUrl && previousImageUrl !== nextImageUrl) {
      try {
        await deleteImageMutation.mutateAsync(previousImageUrl)
      } catch {
        // non-fatal
      }
    }
  }

  return (
    <form
      onSubmit={onFormSubmit}
      noValidate
      className="space-y-4 rounded-2xl border border-border/60 bg-card p-4 text-card-foreground shadow-sm sm:col-span-2"
    >
      <div className="space-y-1.5">
        <label htmlFor="dish-name" className="text-sm font-semibold">
          Dish name
        </label>
        <Input
          id="dish-name"
          placeholder="What did you eat?"
          value={description}
          aria-invalid={invalidField === 'description'}
          aria-describedby={
            invalidField === 'description' ? errorId : undefined
          }
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="dish-rating" className="text-sm font-semibold">
          Rating (1-5)
        </label>
        <Input
          id="dish-rating"
          type="number"
          step="0.1"
          min={1}
          max={5}
          value={rating}
          aria-invalid={invalidField === 'rating'}
          aria-describedby={invalidField === 'rating' ? errorId : undefined}
          onChange={(event) => setRating(event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="dish-photo" className="text-sm font-semibold">
          Photo
        </label>
        <Input
          id="dish-photo"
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
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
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
