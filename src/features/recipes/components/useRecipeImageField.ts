import type { ChangeEvent } from 'react'
import { useEffect, useState } from 'react'

import {
  useDeleteMealImage,
  useUploadMealImage,
} from '@/features/recipes/hooks'
import { SessionExpiredError } from '@/shared/auth/sessionExpired'
import { compressImage } from '@/shared/lib/compressImage'

// State and actions of the recipe image field: pick, compress, preview, remove, upload.
export function useRecipeImageField(savedImageUrl: string | undefined) {
  const uploadImage = useUploadMealImage()
  const deleteImage = useDeleteMealImage()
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
    hasSelectedImage: selectedImageFile !== null,
    isImageMarkedForRemoval,
    imageUploadError,
    isCompressingImage,
    isUploadingImage,
    uploadProgressPercent,
    onImageFileChange,
    onRemoveImage,
    resolveImageUrl,
    deleteReplacedImage,
  }
}
