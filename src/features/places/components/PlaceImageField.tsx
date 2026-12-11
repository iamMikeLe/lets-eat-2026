import type { ChangeEvent } from 'react'
import { useEffect, useState } from 'react'

import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { compressImage } from '@/shared/lib/compressImage'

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
  const [isCompressing, setIsCompressing] = useState(false)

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

    revokeBlobUrl(localPreviewUrl)
    onErrorChange(null)
    updateCompressing(true)

    try {
      const compressed = await compressImage(file)
      onSelectionChange({ file: compressed, isMarkedForRemoval: false })
      setLocalPreviewUrl(URL.createObjectURL(compressed))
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
    <div className="space-y-1">
      <Input
        type="file"
        accept="image/*"
        disabled={isCompressing}
        onChange={onFileChange}
      />
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Cover photo for this place.
        </p>
      )}
      {(previewUrl || existingImageUrl) && !isUploading && !isCompressing ? (
        <Button type="button" variant="outline" onClick={onRemove}>
          Remove image
        </Button>
      ) : null}
      {selection.isMarkedForRemoval ? (
        <p className="text-xs text-muted-foreground">
          Image will be removed when you save changes.
        </p>
      ) : null}
      {isCompressing ? (
        <p className="text-xs text-muted-foreground">Compressing image...</p>
      ) : null}
      {isUploading ? (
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
      {previewUrl ? (
        <div className="mt-2 aspect-[16/9] w-full overflow-hidden rounded-md border bg-muted">
          <img
            src={previewUrl}
            alt="Place preview"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
    </div>
  )
}
