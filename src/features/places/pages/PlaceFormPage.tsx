import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { PlaceFormFields } from '@/features/places/components/PlaceFormFields'
import {
  PlaceImageField,
  type PlaceImageSelection,
} from '@/features/places/components/PlaceImageField'
import {
  buildPlacePayload,
  placeDraftSchema,
  placeSchema,
  type PlaceFormData,
} from '@/features/places/placeForm'
import {
  useCreatePlace,
  useDeletePlaceImage,
  usePlace,
  useUpdatePlace,
  useUploadPlaceImage,
} from '@/features/places/hooks'
import { SessionExpiredError } from '@/shared/auth/sessionExpired'
import { useDraftAutosave, useFormDraft } from '@/shared/forms/useFormDraft'
import { Button } from '@/shared/components/ui/button'

export function PlaceFormPage() {
  const { placeId } = useParams()
  const isEditMode = Boolean(placeId)
  const navigate = useNavigate()

  const placeQuery = usePlace(placeId ?? '')
  const createPlaceMutation = useCreatePlace()
  const updatePlaceMutation = useUpdatePlace(placeId ?? '')
  const uploadImageMutation = useUploadPlaceImage()
  const deleteImageMutation = useDeletePlaceImage()

  const { draft, notice, submitError, submitGuarded, saveDraft, clearDraft } =
    useFormDraft(placeDraftSchema)

  const [imageSelection, setImageSelection] = useState<PlaceImageSelection>({
    file: null,
    isMarkedForRemoval: false,
  })
  const [imageUploadError, setImageUploadError] = useState<string | null>(null)
  const [isCompressingImage, setIsCompressingImage] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [uploadProgressPercent, setUploadProgressPercent] = useState(0)

  const form = useForm<PlaceFormData>({
    resolver: zodResolver(placeSchema),
    defaultValues: draft ?? {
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

  useDraftAutosave(form, saveDraft, clearDraft, imageSelection.file !== null)

  useEffect(() => {
    if (isEditMode && placeQuery.data) {
      const p = placeQuery.data
      form.reset(
        draft ?? {
          name: p.name,
          address: p.address ?? '',
          city: p.city ?? '',
          country: p.country ?? '',
          tags: p.tags.join(', '),
          rating: p.rating ? String(p.rating) : '',
          description: p.description ?? '',
          priceLevel: p.priceLevel ? String(p.priceLevel) : '',
          visitedAt: p.visitedAt ?? '',
        },
      )
    }
  }, [draft, form, isEditMode, placeQuery.data])

  const savePlace = async (values: PlaceFormData) => {
    const currentImageUrl = placeQuery.data?.coverImageUrl
    let nextImageUrl: string | null | undefined =
      imageSelection.isMarkedForRemoval ? null : currentImageUrl

    if (imageSelection.file) {
      setIsUploadingImage(true)
      setUploadProgressPercent(0)
      setImageUploadError(null)

      try {
        nextImageUrl = await uploadImageMutation.mutateAsync({
          file: imageSelection.file,
          onProgress: setUploadProgressPercent,
        })
      } catch (error) {
        setIsUploadingImage(false)
        // An expired login is handled by the form, which keeps its values for after login.
        if (error instanceof SessionExpiredError) throw error
        setImageUploadError('Image upload failed. Please try again.')
        return
      }

      setIsUploadingImage(false)
      setUploadProgressPercent(100)
    }

    const payload = buildPlacePayload(values, nextImageUrl)

    if (isEditMode && placeId) {
      await updatePlaceMutation.mutateAsync(payload)
      clearDraft()

      if (currentImageUrl && currentImageUrl !== nextImageUrl) {
        try {
          await deleteImageMutation.mutateAsync(currentImageUrl)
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
    clearDraft()
    navigate(`/places/${createdPlace.id}`)
  }

  const onSubmit = (values: PlaceFormData) =>
    submitGuarded(values, imageSelection.file !== null, () => savePlace(values))

  const cancel = () => {
    clearDraft()
    navigate('/places')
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
        <p className="text-sm text-destructive">Could not load place.</p>
        <Link to="/places" className="text-sm text-primary underline">
          Back to places
        </Link>
      </div>
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">
          {isEditMode ? 'Edit place' : 'Add place'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isEditMode ? 'Update place details.' : 'Add a new place.'}
        </p>
      </header>

      {notice ? (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      ) : null}

      <section className="rounded-lg border bg-card p-4 text-card-foreground">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4 [&_input]:scroll-mb-[calc(9rem+env(safe-area-inset-bottom))] [&_textarea]:scroll-mb-[calc(9rem+env(safe-area-inset-bottom))] sm:[&_input]:scroll-mb-0 sm:[&_textarea]:scroll-mb-0"
        >
          <PlaceFormFields form={form} />

          <PlaceImageField
            existingImageUrl={placeQuery.data?.coverImageUrl}
            selection={imageSelection}
            onSelectionChange={setImageSelection}
            isUploading={isUploadingImage}
            uploadProgressPercent={uploadProgressPercent}
            error={imageUploadError}
            onErrorChange={setImageUploadError}
            onCompressingChange={setIsCompressingImage}
          />

          {submitError ? (
            <p role="alert" className="text-sm text-destructive">
              {submitError}
            </p>
          ) : null}

          <div className="sticky bottom-[calc(4.0625rem+env(safe-area-inset-bottom))] z-10 -mx-4 flex gap-2 border-t bg-card/95 px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <Button
              type="submit"
              className="flex-1 sm:flex-none"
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
              className="flex-1 sm:flex-none"
              onClick={cancel}
            >
              Cancel
            </Button>
          </div>
        </form>
      </section>
    </main>
  )
}
