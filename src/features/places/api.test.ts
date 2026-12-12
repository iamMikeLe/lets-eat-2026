import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'

import { deletePlace, updatePlace } from './api'
import { setAuthToken } from '@/shared/auth/token'
import { buildValidTestToken } from '@/test/jwt'
import { server } from '@/test/server'

const PLACES = 'https://api.mike-le.info/api/places'
const notFound = () =>
  HttpResponse.json({ error: { message: 'Not Found' } }, { status: 404 })

describe('place writes with an id that Strapi does not know', () => {
  beforeEach(() => {
    setAuthToken(buildValidTestToken())
  })

  it('looks the place up and retries the update with its documentId', async () => {
    const putPaths: string[] = []
    server.use(
      http.put(`${PLACES}/:id`, ({ params }) => {
        putPaths.push(String(params.id))
        return params.id === 'abc'
          ? HttpResponse.json({ data: { documentId: 'abc', name: 'Cafe' } })
          : notFound()
      }),
      http.get(PLACES, () =>
        HttpResponse.json({ data: [{ id: 42, documentId: 'abc' }] }),
      ),
    )

    const place = await updatePlace('42', { name: 'Cafe' })

    expect(place).toMatchObject({ id: 'abc', name: 'Cafe' })
    expect(putPaths).toEqual(['42', 'abc'])
  })

  it('does not retry when the lookup finds nothing', async () => {
    const putPaths: string[] = []
    server.use(
      http.put(`${PLACES}/:id`, ({ params }) => {
        putPaths.push(String(params.id))
        return notFound()
      }),
      http.get(PLACES, () => HttpResponse.json({ data: [] })),
    )

    await expect(updatePlace('42', { name: 'Cafe' })).rejects.toThrow(
      'Not Found',
    )
    expect(putPaths).toEqual(['42'])
  })

  it('looks the place up and retries the delete with its documentId', async () => {
    const deletedPaths: string[] = []
    server.use(
      http.delete(`${PLACES}/:id`, ({ params }) => {
        deletedPaths.push(String(params.id))
        return params.id === 'abc' ? HttpResponse.json({}) : notFound()
      }),
      http.get(PLACES, () =>
        HttpResponse.json({ data: [{ id: 42, documentId: 'abc' }] }),
      ),
    )

    await expect(deletePlace('42')).resolves.toBeUndefined()
    expect(deletedPaths).toEqual(['42', 'abc'])
  })
})
