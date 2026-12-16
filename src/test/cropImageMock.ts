// For vi.mock('@/shared/lib/compressImage', () => import('@/test/cropImageMock')).
// jsdom has no canvas, so cropping is replaced by a pass-through; the frames stay real.
import { vi } from 'vitest'

const actual = await vi.importActual<
  typeof import('@/shared/lib/compressImage')
>('@/shared/lib/compressImage')

export const FOOD_PHOTO_FRAME = actual.FOOD_PHOTO_FRAME
export const PLACE_PHOTO_FRAME = actual.PLACE_PHOTO_FRAME
export const cropImage = (file: File) => Promise.resolve(file)
