import type { ChangeEvent } from 'react'
import { useEffect, useId, useState } from 'react'

import { LazyPhotoCropDialog } from '@/shared/components/LazyPhotoCropDialog'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import {
  cropImage,
  PLACE_PHOTO_FRAME,
  type CropArea,
} from '@/shared/lib/compressImage'

export type PlaceImageSelection = {
  file: File | null
  isMarkedForRemoval: boolean
}

type PlaceImageFieldProps = {
  existingImageUrl?: string
  selection: PlaceImageSelection
  onSelectionChange: (selection: PlaceImageSelection) => void
  isUploading: boolean
  uploadProgressPercent: number
  error: string | null
  onErrorChange: (error: string | null) => void
  onCompressingChange: (isCompressing: boolean) => void
}

function revokeBlobUrl(url: string) {
  if (url.startsWith('blob:')) URL.revokeObjectURL(url)
}

export function PlaceImageField({
  existingImageUrl,
  selection,
  onSelectionChange,
  isUploading,
  uploadProgressPercent,
  error,
  onErrorChange,
  onCompressingChange,
}: PlaceImageFieldProps) {
  const [localPreviewUrl, setLocalPreviewUrl] = useState('')
  const [cropSourceFile, setCropSourceFile] = useState<File | null>(null)
  const [isCompressing, setIsCompressing] = useState(false)
  const inputId = useId()
  const messageId = `${inputId}-message`

  useEffect(() => {
    return () => revokeBlobUrl(localPreviewUrl)
  }, [localPreviewUrl])

  const previewUrl =
    localPreviewUrl ||
    (selection.isMarkedForRemoval ? '' : (existingImageUrl ?? ''))

  const updateCompressing = (next: boolean) => {
    setIsCompressing(next)
    onCompressingChange(next)
  }

  const onFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    if (!file) return

    if (!file.type.startsWith('image/')) {
      onErrorChange('Please choose an image file (jpg, png, webp, etc).')
      return
    }

    // Clear the input so choosing the same file again opens the editor again.
    event.target.value = ''
    onErrorChange(null)
    setCropSourceFile(file)
  }

  const onCropApply = async (area: CropArea) => {
    if (!cropSourceFile) return
    setCropSourceFile(null)
    updateCompressing(true)

    try {
      const cropped = await cropImage(cropSourceFile, area, PLACE_PHOTO_FRAME)
      revokeBlobUrl(localPreviewUrl)
      onSelectionChange({ file: cropped, isMarkedForRemoval: false })
      setLocalPreviewUrl(URL.createObjectURL(cropped))
    } catch {
      onErrorChange('Failed to process image. Please try another file.')
    } finally {
      updateCompressing(false)
    }
  }

  const onRemove = () => {
    revokeBlobUrl(localPreviewUrl)
    setLocalPreviewUrl('')
    onErrorChange(null)
    onSelectionChange({
      file: null,
      isMarkedForRemoval: selection.isMarkedForRemoval || !!existingImageUrl,
    })
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium">
        Cover photo
      </label>
      <Input
        id={inputId}
        type="file"
        accept="image/*"
        disabled={isCompressing}
        aria-invalid={Boolean(error)}
        aria-describedby={messageId}
        className="cursor-pointer items-center file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-semibold file:text-foreground"
        onChange={onFileChange}
      />
      <p
        id={messageId}
        className={
          error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'
        }
      >
        {error ?? 'Optional. A photo of the place.'}
      </p>
      {(previewUrl || existingImageUrl) && !isUploading && !isCompressing ? (
        <Button
          type="button"
          variant="outline"
          onClick={onRemove}
          className="scroll-mb-[calc(9rem+env(safe-area-inset-bottom))] sm:scroll-mb-0"
        >
          Remove image
        </Button>
      ) : null}
      {selection.isMarkedForRemoval ? (
        <p className="text-sm text-muted-foreground">
          Image will be removed when you save changes.
        </p>
      ) : null}
      {isCompressing ? (
        <p className="text-sm text-muted-foreground">Compressing image...</p>
      ) : null}
      {isUploading ? (
        <div className="space-y-1.5">
          <div
            role="progressbar"
            aria-label="Image upload"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={uploadProgressPercent}
            className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${uploadProgressPercent}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Uploading image... {uploadProgressPercent}%
          </p>
        </div>
      ) : null}
      {previewUrl ? (
        <div className="mt-2 aspect-[16/9] w-full overflow-hidden rounded-md border bg-muted">
          <img
            src={previewUrl}
            alt="Place preview"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
      {cropSourceFile ? (
        <LazyPhotoCropDialog
          file={cropSourceFile}
          frame={PLACE_PHOTO_FRAME}
          onApply={onCropApply}
          onCancel={() => setCropSourceFile(null)}
        />
      ) : null}
    </div>
  )
}
