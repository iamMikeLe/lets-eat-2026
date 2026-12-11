import { loadImage } from '@/shared/lib/images'

import { PAPER, PHOTO_RADIUS_MM, type Rect } from './layout'

// 10 pixels per millimetre is about 254 dpi: sharp in print, small as a file.
const PIXELS_PER_MM = 10
const JPEG_QUALITY = 0.85

function decode(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Failed to decode image'))
    image.src = dataUrl
  })
}

// The photo cut to the frame (centre crop, rounded corners) at print
// resolution, as a JPEG data URL; null when it can't be loaded or drawn.
export async function cropPhoto(
  url: string,
  frame: Rect,
): Promise<string | null> {
  const loaded = await loadImage(url)
  if (!loaded) return null

  try {
    const image = await decode(loaded.dataUrl)
    const width = Math.round(frame.width * PIXELS_PER_MM)
    const height = Math.round(frame.height * PIXELS_PER_MM)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) return null

    // Corners outside the rounded clip show the paper colour.
    context.fillStyle = PAPER.background
    context.fillRect(0, 0, width, height)
    context.beginPath()
    context.roundRect(0, 0, width, height, PHOTO_RADIUS_MM * PIXELS_PER_MM)
    context.clip()

    const scale = Math.max(
      width / image.naturalWidth,
      height / image.naturalHeight,
    )
    const drawWidth = image.naturalWidth * scale
    const drawHeight = image.naturalHeight * scale
    context.drawImage(
      image,
      (width - drawWidth) / 2,
      (height - drawHeight) / 2,
      drawWidth,
      drawHeight,
    )
    return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
  } catch {
    return null
  }
}
