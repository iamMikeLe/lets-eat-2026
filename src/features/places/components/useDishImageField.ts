import type { ChangeEvent } from 'react'
import { useEffect, useState } from 'react'

import {
  useDeletePlaceImage,
  useUploadPlaceImage,
} from '@/features/places/hooks'
import {
  cropImage,
  FOOD_PHOTO_FRAME,
  type CropArea,
} from '@/shared/lib/compressImage'

// State and actions of the dish photo: pick, crop, preview, remove, upload.
export function useDishImageField(initialImageUrl: string | null) {
  const uploadImage = useUploadPlaceImage()
  const deleteImage = useDeletePlaceImage()
  const [existingImageUrl, setExistingImageUrl] = useState(initialImageUrl)
  const [localPreviewUrl, setLocalPreviewUrl] = useState('')
  const [cropSourceFile, setCropSourceFile] = useState<File | null>(null)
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

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    if (!file) return
    // Clear the input so choosing the same file again opens the editor again.
    event.target.value = ''
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    setError(null)
    setCropSourceFile(file)
  }

  const onCropCancel = () => setCropSourceFile(null)

  const onCropApply = async (area: CropArea) => {
    if (!cropSourceFile) return
    setCropSourceFile(null)
    setIsCompressing(true)
    try {
      const cropped = await cropImage(cropSourceFile, area, FOOD_PHOTO_FRAME)
      setPendingFile(cropped)
      setLocalPreviewUrl(URL.createObjectURL(cropped))
    } catch {
      setError('Failed to process image.')
    } finally {
      setIsCompressing(false)
    }
  }

  const onRemoveImage = () => {
    setPendingFile(null)
    setLocalPreviewUrl('')
    setExistingImageUrl(null)
  }

  // Resolves to the image URL to save (null = none), or false when the upload failed.
  const resolveImageUrl = async (): Promise<string | null | false> => {
    if (!pendingFile) return existingImageUrl
    setIsUploading(true)
    setProgressPercent(0)
    try {
      return await uploadImage.mutateAsync({
        file: pendingFile,
        onProgress: setProgressPercent,
      })
    } catch {
      setError('Image upload failed.')
      return false
    } finally {
      setIsUploading(false)
    }
  }

  // Removing an image from the media library is best effort.
  const discardImage = async (imageUrl: string) => {
    try {
      await deleteImage.mutateAsync(imageUrl)
    } catch {
      // non-fatal
    }
  }

  return {
    previewUrl,
    cropSourceFile,
    hasPendingFile: pendingFile !== null,
    isCompressing,
    isUploading,
    progressPercent,
    error,
    setError,
    onFileChange,
    onCropApply,
    onCropCancel,
    onRemoveImage,
    resolveImageUrl,
    discardImage,
  }
}
