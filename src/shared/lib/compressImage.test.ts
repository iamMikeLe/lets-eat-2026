import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  clampCropArea,
  cropImage,
  FOOD_PHOTO_FRAME,
  outputSize,
  PLACE_PHOTO_FRAME,
} from './compressImage'

describe('clampCropArea', () => {
  it('rounds the area to whole pixels', () => {
    expect(
      clampCropArea({ x: 10.4, y: 20.6, width: 100.2, height: 75.4 }, 400, 300),
    ).toEqual({ x: 10, y: 21, width: 100, height: 75 })
  })

  it('keeps an area that overshoots the image inside it', () => {
    expect(
      clampCropArea({ x: -3, y: 290, width: 500, height: 40 }, 400, 300),
    ).toEqual({ x: 0, y: 260, width: 400, height: 40 })
  })

  it('keeps at least one pixel when the area is empty', () => {
    expect(
      clampCropArea({ x: 5, y: 5, width: 0, height: 0 }, 400, 300),
    ).toEqual({ x: 5, y: 5, width: 1, height: 1 })
  })

  it('handles an image smaller than the frame (the whole image)', () => {
    expect(
      clampCropArea({ x: 0, y: 0, width: 600, height: 450 }, 200, 150),
    ).toEqual({ x: 0, y: 0, width: 200, height: 150 })
  })
})

describe('outputSize', () => {
  it('scales a large area down to fit the food frame', () => {
    expect(outputSize({ width: 4000, height: 3000 }, FOOD_PHOTO_FRAME)).toEqual(
      { width: 1200, height: 900 },
    )
  })

  it('scales a large area down to fit the place frame', () => {
    expect(
      outputSize({ width: 3200, height: 1800 }, PLACE_PHOTO_FRAME),
    ).toEqual({ width: 1600, height: 900 })
  })

  it('never scales a small area up', () => {
    expect(outputSize({ width: 200, height: 150 }, FOOD_PHOTO_FRAME)).toEqual({
      width: 200,
      height: 150,
    })
  })

  it('fits a very wide area by its width', () => {
    expect(outputSize({ width: 6000, height: 300 }, FOOD_PHOTO_FRAME)).toEqual({
      width: 1200,
      height: 60,
    })
  })

  it('fits a very tall area by its height', () => {
    expect(outputSize({ width: 300, height: 6000 }, FOOD_PHOTO_FRAME)).toEqual({
      width: 45,
      height: 900,
    })
  })
})

describe('cropImage', () => {
  const drawImage = vi.fn()
  let encodedTypes: string[]
  let supportedTypes: string[]

  beforeEach(() => {
    encodedTypes = []
    supportedTypes = ['image/webp', 'image/jpeg']

    class FakeImage {
      width = 2000
      height = 1500
      onload: () => void = () => {}
      onerror: () => void = () => {}
      set src(_value: string) {
        queueMicrotask(() => this.onload())
      }
    }
    vi.stubGlobal('Image', FakeImage)
    URL.createObjectURL = vi.fn(() => 'blob:photo')
    URL.revokeObjectURL = vi.fn()

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
    } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
      function (callback, type) {
        const requested = type ?? 'image/png'
        encodedTypes.push(requested)
        // Browsers that cannot encode a type quietly return a PNG.
        const actual = supportedTypes.includes(requested)
          ? requested
          : 'image/png'
        callback(new Blob(['x'], { type: actual }))
      },
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    drawImage.mockReset()
  })

  it('draws only the chosen area at the output size and saves WebP', async () => {
    const file = await cropImage(
      new File(['x'], 'ramen.png', { type: 'image/png' }),
      { x: 100, y: 50, width: 1600, height: 1200 },
      FOOD_PHOTO_FRAME,
    )

    expect(drawImage).toHaveBeenCalledWith(
      expect.anything(),
      100,
      50,
      1600,
      1200,
      0,
      0,
      1200,
      900,
    )
    expect(file.type).toBe('image/webp')
    expect(file.name).toBe('ramen.webp')
  })

  it('saves JPEG when the browser cannot encode WebP', async () => {
    supportedTypes = ['image/jpeg']

    const file = await cropImage(
      new File(['x'], 'ramen.png', { type: 'image/png' }),
      { x: 0, y: 0, width: 400, height: 300 },
      FOOD_PHOTO_FRAME,
    )

    expect(encodedTypes).toEqual(['image/webp', 'image/jpeg'])
    expect(file.type).toBe('image/jpeg')
    expect(file.name).toBe('ramen.jpg')
  })

  it('fails when the browser cannot encode the picture', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
      (callback) => callback(null),
    )

    await expect(
      cropImage(
        new File(['x'], 'a.png', { type: 'image/png' }),
        { x: 0, y: 0, width: 10, height: 10 },
        FOOD_PHOTO_FRAME,
      ),
    ).rejects.toThrow('Compression failed')
  })

  it('fails when the picture cannot be loaded', async () => {
    class BrokenImage {
      onload: () => void = () => {}
      onerror: () => void = () => {}
      set src(_value: string) {
        queueMicrotask(() => this.onerror())
      }
    }
    vi.stubGlobal('Image', BrokenImage)

    await expect(
      cropImage(
        new File(['x'], 'bad.png', { type: 'image/png' }),
        { x: 0, y: 0, width: 10, height: 10 },
        FOOD_PHOTO_FRAME,
      ),
    ).rejects.toThrow('Failed to load image')
  })
})
