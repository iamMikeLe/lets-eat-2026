import type { ChangeEvent, FormEvent } from 'react'
import { useEffect, useState } from 'react'

import { deletePlaceImageByUrl, uploadPlaceImage } from '@/features/places/api'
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

    if (description.trim().length === 0) {
      setError('Description is required.')
      return
    }
    const ratingValue = Number(rating)
    if (!Number.isFinite(ratingValue) || ratingValue < 1 || ratingValue > 5) {
      setError('Rating must be between 1 and 5.')
      return
    }

    let nextImageUrl: string | null = existingImageUrl
    const previousImageUrl = initialValues?.imageUrl ?? null

    if (pendingFile) {
      setIsUploading(true)
      setProgressPercent(0)
      try {
        nextImageUrl = await uploadPlaceImage(pendingFile, setProgressPercent)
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
        await deletePlaceImageByUrl(previousImageUrl)
      } catch {
        // non-fatal
      }
    }
  }

  return (
    <form
      onSubmit={onFormSubmit}
      className="space-y-3 rounded-md border bg-card p-3 text-card-foreground sm:col-span-2"
    >
      <Input
        placeholder="Dish description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <Input
        type="number"
        step="0.1"
        min={1}
        max={5}
        placeholder="Rating (1-5)"
        value={rating}
        onChange={(event) => setRating(event.target.value)}
      />
      <Input
        type="file"
        accept="image/*"
        disabled={isCompressing}
        onChange={onFileChange}
      />
      {previewUrl ? (
        <div className="aspect-[4/3] w-full overflow-hidden rounded-md border bg-muted">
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
        <p className="text-xs text-muted-foreground">Compressing image...</p>
      ) : null}
      {isUploading ? (
        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Uploading... {progressPercent}%
          </p>
        </div>
      ) : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      <div className="flex gap-2">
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
