import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { server } from '@/test/server'

import { loadImage } from './images'

describe('loadImage', () => {
  it('gives null when the image cannot be fetched', async () => {
    server.use(
      http.get(
        'https://photos.test/missing.jpg',
        () => new HttpResponse(null, { status: 404 }),
      ),
    )

    expect(await loadImage('https://photos.test/missing.jpg')).toBeNull()
  })

  it('gives null when the request fails', async () => {
    server.use(
      http.get('https://photos.test/down.jpg', () => HttpResponse.error()),
    )

    expect(await loadImage('https://photos.test/down.jpg')).toBeNull()
  })
})
