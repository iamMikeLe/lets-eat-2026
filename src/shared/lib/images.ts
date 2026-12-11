export type LoadedImage = {
  dataUrl: string
  format: 'JPEG' | 'PNG'
  width: number
  height: number
  // The decoded picture, so callers can draw it without decoding again.
  element: HTMLImageElement
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function decodeImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to decode image'))
    img.src = dataUrl
  })
}

// Fetches an image as a data URL with its size, or null when it can't be loaded.
export async function loadImage(url: string): Promise<LoadedImage | null> {
  try {
    const response = await fetch(url, { mode: 'cors' })
    if (!response.ok) return null
    const blob = await response.blob()
    const dataUrl = await blobToDataUrl(blob)
    const element = await decodeImage(dataUrl)
    const format: 'JPEG' | 'PNG' = blob.type.includes('png') ? 'PNG' : 'JPEG'
    return {
      dataUrl,
      format,
      width: element.naturalWidth,
      height: element.naturalHeight,
      element,
    }
  } catch {
    return null
  }
}
