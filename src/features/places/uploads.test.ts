import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'

import { deletePlaceImageByUrl, uploadPlaceImage } from './uploads'
import { SessionExpiredError } from '@/shared/auth/sessionExpired'
import { setAuthToken } from '@/shared/auth/token'
import { buildValidTestToken } from '@/test/jwt'
import { server } from '@/test/server'

const API = 'https://api.mike-le.info/api'
const photo = new File(['x'], 'soup.jpg', { type: 'image/jpeg' })

describe('place image uploads', () => {
  let token: string

  beforeEach(() => {
    token = buildValidTestToken()
    setAuthToken(token)
  })

  it('uploads a file and returns its full image url', async () => {
    let authorization: string | null = null
    server.use(
      http.post(`${API}/upload`, ({ request }) => {
        authorization = request.headers.get('Authorization')
        return HttpResponse.json([{ id: 5, url: '/uploads/soup.jpg' }])
      }),
    )

    await expect(uploadPlaceImage(photo)).resolves.toBe(
      'https://api.mike-le.info/uploads/soup.jpg',
    )
    expect(authorization).toBe(`Bearer ${token}`)
  })

  it('fails when the server rejects the upload', async () => {
    server.use(
      http.post(`${API}/upload`, () => new HttpResponse(null, { status: 500 })),
    )

    await expect(uploadPlaceImage(photo)).rejects.toThrow(
      'Image upload failed with status 500',
    )
  })

  it('throws SessionExpiredError when the upload gets a 401', async () => {
    server.use(
      http.post(`${API}/upload`, () => new HttpResponse(null, { status: 401 })),
    )

    await expect(uploadPlaceImage(photo)).rejects.toBeInstanceOf(
      SessionExpiredError,
    )
  })

  it('fails when the response has no usable file', async () => {
    server.use(http.post(`${API}/upload`, () => HttpResponse.json([])))

    await expect(uploadPlaceImage(photo)).rejects.toThrow(
      'Failed to upload image',
    )
  })

  it('fails on a response that is not JSON', async () => {
    server.use(http.post(`${API}/upload`, () => HttpResponse.text('oops')))

    await expect(uploadPlaceImage(photo)).rejects.toThrow(
      'Invalid upload response payload',
    )
  })

  it('deletes an image straight from its metadata url', async () => {
    let deletedId: string | readonly string[] | undefined
    server.use(
      http.delete(`${API}/upload/files/:id`, ({ params }) => {
        deletedId = params.id
        return HttpResponse.json({})
      }),
    )

    await deletePlaceImageByUrl(`${API}/upload/files/9`)

    expect(deletedId).toBe('9')
  })

  it('looks up the file by url, then deletes it', async () => {
    let deletedId: string | readonly string[] | undefined
    server.use(
      http.get(`${API}/upload/files`, () =>
        HttpResponse.json([{ id: 12, url: '/uploads/soup.jpg' }]),
      ),
      http.delete(`${API}/upload/files/:id`, ({ params }) => {
        deletedId = params.id
        return HttpResponse.json({})
      }),
    )

    await deletePlaceImageByUrl('https://api.mike-le.info/uploads/soup.jpg')

    expect(deletedId).toBe('12')
  })

  it('does nothing when the file is not found', async () => {
    server.use(http.get(`${API}/upload/files`, () => HttpResponse.json([])))

    await expect(
      deletePlaceImageByUrl('https://api.mike-le.info/uploads/gone.jpg'),
    ).resolves.toBeUndefined()
  })

  it('does nothing for a url outside the API, without any request', async () => {
    await expect(
      deletePlaceImageByUrl('https://other.example/pic.jpg'),
    ).resolves.toBeUndefined()
  })

  it('fails when the delete is rejected', async () => {
    server.use(
      http.delete(
        `${API}/upload/files/9`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    )

    await expect(
      deletePlaceImageByUrl(`${API}/upload/files/9`),
    ).rejects.toThrow('Failed to delete uploaded image with id "9"')
  })

  it('expires the session when the delete gets a 401', async () => {
    server.use(
      http.delete(
        `${API}/upload/files/9`,
        () => new HttpResponse(null, { status: 401 }),
      ),
    )

    await expect(
      deletePlaceImageByUrl(`${API}/upload/files/9`),
    ).rejects.toBeInstanceOf(SessionExpiredError)
  })

  it('expires the session when the file lookup gets a 401', async () => {
    server.use(
      http.get(
        `${API}/upload/files`,
        () => new HttpResponse(null, { status: 401 }),
      ),
    )

    await expect(
      deletePlaceImageByUrl('/uploads/soup.jpg'),
    ).rejects.toBeInstanceOf(SessionExpiredError)
  })
})
