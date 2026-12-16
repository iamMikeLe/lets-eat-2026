import type { ChangeEvent } from 'react'
import { useEffect, useState } from 'react'

import {
  useDeleteMealImage,
  useUploadMealImage,
} from '@/features/recipes/hooks'
import { SessionExpiredError } from '@/shared/auth/sessionExpired'
import {
  cropImage,
  FOOD_PHOTO_FRAME,
  type CropArea,
} from '@/shared/lib/compressImage'

// State and actions of the recipe image field: pick, crop, preview, remove, upload.
export function useRecipeImageField(savedImageUrl: string | undefined) {
  const uploadImage = useUploadMealImage()
  const deleteImage = useDeleteMealImage()
  const [cropSourceFile, setCropSourceFile] = useState<File | null>(null)
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null)
  const [localImagePreviewUrl, setLocalImagePreviewUrl] = useState<string>('')
  const [isImageMarkedForRemoval, setIsImageMarkedForRemoval] = useState(false)
  const [imageUploadError, setImageUploadError] = useState<string | null>(null)
  const [isCompressingImage, setIsCompressingImage] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [uploadProgressPercent, setUploadProgressPercent] = useState(0)

  useEffect(() => {
    return () => {
      if (localImagePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(localImagePreviewUrl)
      }
    }
  }, [localImagePreviewUrl])

  const imagePreviewUrl =
    localImagePreviewUrl || (isImageMarkedForRemoval ? '' : savedImageUrl || '')

  const onImageFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null

    if (!file) return
    // Clear the input so choosing the same file again opens the editor again.
    event.target.value = ''

    if (!file.type.startsWith('image/')) {
      setImageUploadError('Please choose an image file (jpg, png, webp, etc).')
      return
    }

    setImageUploadError(null)
    setCropSourceFile(file)
  }

  const onCropCancel = () => setCropSourceFile(null)

  const onCropApply = async (area: CropArea) => {
    if (!cropSourceFile) return
    setCropSourceFile(null)
    setIsCompressingImage(true)

    try {
      const cropped = await cropImage(cropSourceFile, area, FOOD_PHOTO_FRAME)
      if (localImagePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(localImagePreviewUrl)
      }
      setSelectedImageFile(cropped)
      setIsImageMarkedForRemoval(false)
      setLocalImagePreviewUrl(URL.createObjectURL(cropped))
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

    if (savedImageUrl) {
      setIsImageMarkedForRemoval(true)
    }
  }

  // Resolves to the image URL to save (null = removed), or false when the upload failed.
  const resolveImageUrl = async (): Promise<
    string | null | undefined | false
  > => {
    const nextImageUrl = isImageMarkedForRemoval ? null : savedImageUrl

    if (!selectedImageFile) return nextImageUrl

    setIsUploadingImage(true)
    setUploadProgressPercent(0)
    setImageUploadError(null)

    try {
      const uploadedUrl = await uploadImage.mutateAsync({
        file: selectedImageFile,
        onProgress: setUploadProgressPercent,
      })
      setIsUploadingImage(false)
      setUploadProgressPercent(100)
      return uploadedUrl
    } catch (error) {
      setIsUploadingImage(false)
      // An expired login is handled by the form, which keeps its values for after login.
      if (error instanceof SessionExpiredError) throw error
      setImageUploadError('Image upload failed. Please try again.')
      return false
    }
  }

  // Deletes the replaced image after the recipe is saved; false when that failed.
  const deleteReplacedImage = async (imageUrl: string): Promise<boolean> => {
    try {
      await deleteImage.mutateAsync(imageUrl)
      return true
    } catch {
      setImageUploadError(
        'Recipe saved, but old image could not be deleted from Media Library.',
      )
      return false
    }
  }

  return {
    imagePreviewUrl,
    cropSourceFile,
    hasSelectedImage: selectedImageFile !== null,
    isImageMarkedForRemoval,
    imageUploadError,
    isCompressingImage,
    isUploadingImage,
    uploadProgressPercent,
    onImageFileChange,
    onCropApply,
    onCropCancel,
    onRemoveImage,
    resolveImageUrl,
    deleteReplacedImage,
  }
}
