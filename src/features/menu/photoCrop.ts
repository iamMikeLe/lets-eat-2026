import { loadImage } from '@/shared/lib/images'

import { PAPER, PHOTO_RADIUS_MM, type Rect } from './layout'

// 10 pixels per millimetre is about 254 dpi: sharp in print, small as a file.
const PIXELS_PER_MM = 10
const JPEG_QUALITY = 0.85

// Where an image of the given size lands on a canvas that fills `frame`: the
// canvas size in pixels, and the image scaled to cover it and centred.
export function coverCrop(
  frame: Rect,
  imageWidth: number,
  imageHeight: number,
) {
  const width = Math.round(frame.width * PIXELS_PER_MM)
  const height = Math.round(frame.height * PIXELS_PER_MM)
  const scale = Math.max(width / imageWidth, height / imageHeight)
  const drawWidth = imageWidth * scale
  const drawHeight = imageHeight * scale
  return {
    width,
    height,
    drawX: (width - drawWidth) / 2,
    drawY: (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  }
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
    const { width, height, drawX, drawY, drawWidth, drawHeight } = coverCrop(
      frame,
      loaded.width,
      loaded.height,
    )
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
    context.drawImage(loaded.element, drawX, drawY, drawWidth, drawHeight)
    return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
  } catch {
    return null
  }
}
