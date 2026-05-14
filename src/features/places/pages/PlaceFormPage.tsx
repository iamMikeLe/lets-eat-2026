import { zodResolver } from '@hookform/resolvers/zod'
import type { ChangeEvent } from 'react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'

import { deletePlaceImageByUrl, uploadPlaceImage } from '@/features/places/api'
import {
  useCreatePlace,
  usePlace,
  useUpdatePlace,
} from '@/features/places/hooks'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { compressImage } from '@/shared/lib/compressImage'

const placeSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  tags: z.string().optional(),
  rating: z.string().optional(),
  description: z.string().optional(),
  priceLevel: z.string().optional(),
  visitedAt: z.string().optional(),
})

type PlaceFormData = z.infer<typeof placeSchema>

function parseOptionalNumber(value?: string): number | undefined {
  if (!value?.trim()) return undefined
  const next = Number(value)
  return Number.isFinite(next) ? next : undefined
}

export function PlaceFormPage() {
  const { placeId } = useParams()
  const isEditMode = Boolean(placeId)
  const navigate = useNavigate()

  const placeQuery = usePlace(placeId ?? '')
  const createPlaceMutation = useCreatePlace()
  const updatePlaceMutation = useUpdatePlace(placeId ?? '')

  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null)
  const [localImagePreviewUrl, setLocalImagePreviewUrl] = useState<string>('')
  const [isImageMarkedForRemoval, setIsImageMarkedForRemoval] = useState(false)
  const [imageUploadError, setImageUploadError] = useState<string | null>(null)
  const [isCompressingImage, setIsCompressingImage] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [uploadProgressPercent, setUploadProgressPercent] = useState(0)

  const form = useForm<PlaceFormData>({
    resolver: zodResolver(placeSchema),
    defaultValues: {
      name: '',
      address: '',
      city: '',
      country: '',
      tags: '',
      rating: '',
      description: '',
      priceLevel: '',
      visitedAt: '',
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
    if (isEditMode && placeQuery.data) {
      const p = placeQuery.data
      form.reset({
        name: p.name,
        address: p.address ?? '',
        city: p.city ?? '',
        country: p.country ?? '',
        tags: p.tags.join(', '),
        rating: p.rating ? String(p.rating) : '',
        description: p.description ?? '',
        priceLevel: p.priceLevel ? String(p.priceLevel) : '',
        visitedAt: p.visitedAt ?? '',
      })
    }
  }, [form, isEditMode, placeQuery.data])

  const imagePreviewUrl =
    localImagePreviewUrl ||
    (isImageMarkedForRemoval ? '' : placeQuery.data?.coverImageUrl || '')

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

    if (placeQuery.data?.coverImageUrl) {
      setIsImageMarkedForRemoval(true)
    }
  }

  const onSubmit = async (values: PlaceFormData) => {
    const currentImageUrl = placeQuery.data?.coverImageUrl
    let nextImageUrl: string | null | undefined = isImageMarkedForRemoval
      ? null
      : currentImageUrl

    if (selectedImageFile) {
      setIsUploadingImage(true)
      setUploadProgressPercent(0)
      setImageUploadError(null)

      try {
        nextImageUrl = await uploadPlaceImage(selectedImageFile, (percent) => {
          setUploadProgressPercent(percent)
        })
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
      address: values.address?.trim() || undefined,
      city: values.city?.trim() || undefined,
      country: values.country?.trim() || undefined,
      tags: values.tags
        ? values.tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean)
        : [],
      rating: parseOptionalNumber(values.rating) ?? 0,
      description: values.description?.trim() || undefined,
      priceLevel: parseOptionalNumber(values.priceLevel),
      visitedAt: values.visitedAt?.trim() || undefined,
      coverImageUrl: nextImageUrl,
    }

    if (isEditMode && placeId) {
      await updatePlaceMutation.mutateAsync(payload)

      if (currentImageUrl && currentImageUrl !== nextImageUrl) {
        try {
          await deletePlaceImageByUrl(currentImageUrl)
        } catch {
          setImageUploadError(
            'Place saved, but old image could not be deleted from Media Library.',
          )
          return
        }
      }

      navigate(`/places/${placeId}`)
      return
    }

    const createdPlace = await createPlaceMutation.mutateAsync(payload)
    navigate(`/places/${createdPlace.id}`)
  }

  if (isEditMode && placeQuery.isLoading) {
    return (
      <p className="mx-auto mt-10 max-w-3xl px-6 text-sm text-muted-foreground">
        Loading...
      </p>
    )
  }

  if (isEditMode && placeQuery.isError) {
    return (
      <div className="mx-auto mt-10 max-w-3xl space-y-3 px-6">
        <p className="text-sm text-red-600">Could not load place.</p>
        <Link to="/places" className="text-sm text-primary underline">
          Back to places
        </Link>
      </div>
    )
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">
          {isEditMode ? 'Edit place' : 'Add place'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isEditMode ? 'Update place details.' : 'Add a new place.'}
        </p>
      </header>

      <section className="rounded-lg border bg-card p-4 text-card-foreground">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Input placeholder="Place name" {...form.register('name')} />
            {form.formState.errors.name ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1">
            <Input placeholder="Address" {...form.register('address')} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input placeholder="City" {...form.register('city')} />
            <Input placeholder="Country" {...form.register('country')} />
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
              step="0.1"
              min={0}
              max={5}
              placeholder="Rating (0-5)"
              {...form.register('rating')}
            />
            <Input
              type="number"
              min={1}
              max={4}
              placeholder="Price level (1-4)"
              {...form.register('priceLevel')}
            />
            <Input
              type="date"
              placeholder="Visited at"
              {...form.register('visitedAt')}
            />
          </div>

          <div className="space-y-1">
            <textarea
              placeholder="Your review"
              rows={4}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              {...form.register('description')}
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
                Cover photo for this place.
              </p>
            )}
            {(imagePreviewUrl || placeQuery.data?.coverImageUrl) &&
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
                  alt="Place preview"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}
          </div>

          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={
                createPlaceMutation.isPending ||
                updatePlaceMutation.isPending ||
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
                    : 'Add place'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/places')}
            >
              Cancel
            </Button>
          </div>
        </form>
      </section>
    </main>
  )
}
