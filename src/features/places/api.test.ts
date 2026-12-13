import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'

import { deletePlace, togglePlaceFavorite, updatePlace } from './api'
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

  it('asks for the place meals when looking up a place to update', async () => {
    const lookup: { params?: URLSearchParams } = {}
    server.use(
      http.put(`${PLACES}/:id`, ({ params }) =>
        params.id === 'abc'
          ? HttpResponse.json({ data: { documentId: 'abc', name: 'Cafe' } })
          : notFound(),
      ),
      http.get(PLACES, ({ request }) => {
        lookup.params = new URL(request.url).searchParams
        return HttpResponse.json({ data: [{ id: 42, documentId: 'abc' }] })
      }),
    )

    await updatePlace('42', { name: 'Cafe' })

    expect(lookup.params?.get('populate[placeMeals]')).toBe('true')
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

  it('looks the place up and retries the favourite toggle with its documentId', async () => {
    const putBodies: Record<string, unknown> = {}
    server.use(
      http.put(`${PLACES}/:id`, async ({ params, request }) => {
        putBodies[String(params.id)] = await request.json()
        return params.id === 'abc'
          ? HttpResponse.json({
              data: { documentId: 'abc', name: 'X', isFavorite: true },
            })
          : notFound()
      }),
      http.get(PLACES, () =>
        HttpResponse.json({ data: [{ id: 42, documentId: 'abc' }] }),
      ),
    )

    const result = await togglePlaceFavorite('42', true)

    expect(result).toMatchObject({ id: 'abc', isFavorite: true })
    expect(putBodies).toEqual({
      '42': { data: { isFavorite: true } },
      abc: { data: { isFavorite: true } },
    })
  })

  it('sends a delete without a JSON content type but with the login token', async () => {
    let contentType: string | null = 'unset'
    let authorization: string | null = null
    server.use(
      http.delete(`${PLACES}/:id`, ({ request }) => {
        contentType = request.headers.get('Content-Type')
        authorization = request.headers.get('Authorization')
        return HttpResponse.json({})
      }),
    )

    await deletePlace('42')

    expect(contentType).toBeNull()
    expect(authorization).toMatch(/^Bearer /)
  })

  it('sends an update with a JSON content type', async () => {
    let contentType: string | null = null
    server.use(
      http.put(`${PLACES}/:id`, ({ request }) => {
        contentType = request.headers.get('Content-Type')
        return HttpResponse.json({ data: { documentId: '42', name: 'X' } })
      }),
    )

    await updatePlace('42', { name: 'X' })

    expect(contentType).toBe('application/json')
  })

  it('asks for the place meals and matches by id or documentId when looking up', async () => {
    const lookup: { params?: URLSearchParams } = {}
    server.use(
      http.delete(`${PLACES}/:id`, ({ params }) =>
        params.id === 'abc' ? HttpResponse.json({}) : notFound(),
      ),
      http.get(PLACES, ({ request }) => {
        lookup.params = new URL(request.url).searchParams
        return HttpResponse.json({ data: [{ id: 42, documentId: 'abc' }] })
      }),
    )

    await deletePlace('42')

    expect(lookup.params?.get('populate[placeMeals]')).toBe('true')
    expect(lookup.params?.get('filters[$or][0][id][$eq]')).toBe('42')
    expect(lookup.params?.get('filters[$or][1][documentId][$eq]')).toBe('42')
  })
})
