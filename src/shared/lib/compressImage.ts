// Crop a photo to the area the user framed, shrink it to the frame's size limit and
// encode it as WebP (JPEG in browsers that cannot encode WebP).

const DEFAULT_TARGET_BYTES = 100 * 1024 // about the size of today's photos (median 82 KB)

export type CropArea = { x: number; y: number; width: number; height: number }

export type PhotoFrame = {
  aspect: number
  maxWidth: number
  maxHeight: number
}

// Food photos (dishes, recipes) are 4:3; place cover photos are 16:9.
export const FOOD_PHOTO_FRAME: PhotoFrame = {
  aspect: 4 / 3,
  maxWidth: 1200,
  maxHeight: 900,
}
export const PLACE_PHOTO_FRAME: PhotoFrame = {
  aspect: 16 / 9,
  maxWidth: 1600,
  maxHeight: 900,
}

// Whole pixels, at least 1 x 1, and inside the picture.
export function clampCropArea(
  area: CropArea,
  imageWidth: number,
  imageHeight: number,
): CropArea {
  const width = Math.min(Math.max(Math.round(area.width), 1), imageWidth)
  const height = Math.min(Math.max(Math.round(area.height), 1), imageHeight)
  const x = Math.min(Math.max(Math.round(area.x), 0), imageWidth - width)
  const y = Math.min(Math.max(Math.round(area.y), 0), imageHeight - height)
  return { x, y, width, height }
}

// Shrinks the area to fit the frame's size limit, keeping its shape; never scales up.
export function outputSize(
  area: Pick<CropArea, 'width' | 'height'>,
  frame: PhotoFrame,
): { width: number; height: number } {
  const scale = Math.min(
    1,
    frame.maxWidth / area.width,
    frame.maxHeight / area.height,
  )
  return {
    width: Math.max(Math.round(area.width * scale), 1),
    height: Math.max(Math.round(area.height * scale), 1),
  }
}

function loadPicture(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Failed to load image'))
    }
    img.src = objectUrl
  })
}

function encode(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Compression failed')),
      type,
      quality,
    )
  })
}

export async function cropImage(
  file: File,
  area: CropArea,
  frame: PhotoFrame,
  targetBytes = DEFAULT_TARGET_BYTES,
): Promise<File> {
  const img = await loadPicture(file)
  const source = clampCropArea(area, img.width, img.height)
  const { width, height } = outputSize(source, frame)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas not supported')
  ctx.drawImage(
    img,
    source.x,
    source.y,
    source.width,
    source.height,
    0,
    0,
    width,
    height,
  )

  // A browser that cannot encode WebP returns a PNG instead; then use JPEG.
  let quality = 0.8
  let blob = await encode(canvas, 'image/webp', quality)
  if (blob.type !== 'image/webp') {
    blob = await encode(canvas, 'image/jpeg', quality)
  }
  while (blob.size > targetBytes && quality > 0.1) {
    quality = Math.max(quality - 0.1, 0.1)
    blob = await encode(canvas, blob.type, quality)
  }

  const extension = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const name = file.name.replace(/\.[^.]+$/, '') + `.${extension}`
  return new File([blob], name, { type: blob.type })
}
