import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { server } from '@/test/server'

import { cropPhoto, coverCrop } from './photoCrop'

const frame = { x: 0, y: 0, width: 80, height: 50 }

describe('coverCrop', () => {
  it('fills the frame from a wide image and trims the sides', () => {
    // 800 x 500 px canvas; a 2000 x 500 image keeps its size (scale 1) and loses 600 px on each side.
    const crop = coverCrop(frame, 2000, 500)

    expect(crop).toMatchObject({ width: 800, height: 500 })
    expect(crop.drawHeight).toBeCloseTo(500)
    expect(crop.drawWidth).toBeCloseTo(2000)
    expect(crop.drawX).toBeCloseTo(-600)
    expect(crop.drawY).toBeCloseTo(0)
  })

  it('fills the frame from a tall image and trims top and bottom', () => {
    const crop = coverCrop(frame, 400, 1000)

    expect(crop.drawWidth).toBeCloseTo(800)
    expect(crop.drawHeight).toBeCloseTo(2000)
    expect(crop.drawX).toBeCloseTo(0)
    expect(crop.drawY).toBeCloseTo(-750)
  })
})

describe('cropPhoto', () => {
  it('gives null when the photo cannot be fetched', async () => {
    server.use(
      http.get(
        'https://photos.test/gone.jpg',
        () => new HttpResponse(null, { status: 404 }),
      ),
    )

    expect(await cropPhoto('https://photos.test/gone.jpg', frame)).toBeNull()
  })
})
