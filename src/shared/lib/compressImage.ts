// Resize + JPEG compress images client-side before upload.

const DEFAULT_TARGET_BYTES = 1 * 1024 * 1024 // 1MB
const DEFAULT_MAX_WIDTH = 800
const DEFAULT_MAX_HEIGHT = 600

export type CompressImageOptions = {
  targetBytes?: number
  maxWidth?: number
  maxHeight?: number
}

export async function compressImage(
  file: File,
  options: CompressImageOptions = {},
): Promise<File> {
  const targetBytes = options.targetBytes ?? DEFAULT_TARGET_BYTES
  const maxWidth = options.maxWidth ?? DEFAULT_MAX_WIDTH
  const maxHeight = options.maxHeight ?? DEFAULT_MAX_HEIGHT

  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(objectUrl)

      let { width, height } = img
      const widthRatio = width / maxWidth
      const heightRatio = height / maxHeight
      if (widthRatio > 1 || heightRatio > 1) {
        const scale = Math.max(widthRatio, heightRatio)
        width = Math.round(width / scale)
        height = Math.round(height / scale)
      }

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Canvas not supported'))
        return
      }
      ctx.drawImage(img, 0, 0, width, height)

      // Reduce quality until under target size
      let quality = 0.85
      const tryCompress = () => {
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Compression failed'))
              return
            }
            if (blob.size <= targetBytes || quality <= 0.1) {
              const compressedName = file.name.replace(/\.[^.]+$/, '.jpg')
              resolve(new File([blob], compressedName, { type: 'image/jpeg' }))
            } else {
              quality = Math.max(quality - 0.1, 0.1)
              tryCompress()
            }
          },
          'image/jpeg',
          quality,
        )
      }
      tryCompress()
    }

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Failed to load image'))
    }

    img.src = objectUrl
  })
}
