import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'

import { deleteRecipe, toggleRecipeFavorite, updateRecipe } from './api'
import { setAuthToken } from '@/shared/auth/token'
import { buildValidTestToken } from '@/test/jwt'
import { server } from '@/test/server'

const MEALS = 'https://api.mike-le.info/api/meals'
const notFound = () =>
  HttpResponse.json({ error: { message: 'Not Found' } }, { status: 404 })

describe('recipe writes with an id that Strapi does not know', () => {
  beforeEach(() => {
    setAuthToken(buildValidTestToken())
  })

  it('looks the recipe up and retries the update with its documentId', async () => {
    const putPaths: string[] = []
    server.use(
      http.put(`${MEALS}/:id`, ({ params }) => {
        putPaths.push(String(params.id))
        return params.id === 'abc'
          ? HttpResponse.json({ data: { documentId: 'abc', name: 'Soup' } })
          : notFound()
      }),
      http.get(MEALS, () =>
        HttpResponse.json({ data: [{ id: 42, documentId: 'abc' }] }),
      ),
    )

    const recipe = await updateRecipe('42', { name: 'Soup' })

    expect(recipe).toMatchObject({ id: 'abc', name: 'Soup' })
    expect(putPaths).toEqual(['42', 'abc'])
  })

  it('does not retry when the lookup finds nothing', async () => {
    const putPaths: string[] = []
    server.use(
      http.put(`${MEALS}/:id`, ({ params }) => {
        putPaths.push(String(params.id))
        return notFound()
      }),
      http.get(MEALS, () => HttpResponse.json({ data: [] })),
    )

    await expect(updateRecipe('42', { name: 'Soup' })).rejects.toThrow(
      'Not Found',
    )
    expect(putPaths).toEqual(['42'])
  })

  it('looks the recipe up and retries the delete with its documentId', async () => {
    const deletedPaths: string[] = []
    server.use(
      http.delete(`${MEALS}/:id`, ({ params }) => {
        deletedPaths.push(String(params.id))
        return params.id === 'abc' ? HttpResponse.json({}) : notFound()
      }),
      http.get(MEALS, () =>
        HttpResponse.json({ data: [{ id: 42, documentId: 'abc' }] }),
      ),
    )

    await expect(deleteRecipe('42')).resolves.toBeUndefined()
    expect(deletedPaths).toEqual(['42', 'abc'])
  })

  it('looks the recipe up and retries the favourite toggle with its documentId', async () => {
    const putBodies: Record<string, unknown> = {}
    server.use(
      http.put(`${MEALS}/:id`, async ({ params, request }) => {
        putBodies[String(params.id)] = await request.json()
        return params.id === 'abc'
          ? HttpResponse.json({
              data: { documentId: 'abc', name: 'X', isFavorite: true },
            })
          : notFound()
      }),
      http.get(MEALS, () =>
        HttpResponse.json({ data: [{ id: 42, documentId: 'abc' }] }),
      ),
    )

    const result = await toggleRecipeFavorite('42', true)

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
      http.delete(`${MEALS}/:id`, ({ request }) => {
        contentType = request.headers.get('Content-Type')
        authorization = request.headers.get('Authorization')
        return HttpResponse.json({})
      }),
    )

    await deleteRecipe('42')

    expect(contentType).toBeNull()
    expect(authorization).toMatch(/^Bearer /)
  })

  it('sends an update with a JSON content type', async () => {
    let contentType: string | null = null
    server.use(
      http.put(`${MEALS}/:id`, ({ request }) => {
        contentType = request.headers.get('Content-Type')
        return HttpResponse.json({ data: { documentId: '42', name: 'X' } })
      }),
    )

    await updateRecipe('42', { name: 'X' })

    expect(contentType).toBe('application/json')
  })

  it('matches by id or documentId when looking up', async () => {
    const lookup: { params?: URLSearchParams } = {}
    server.use(
      http.delete(`${MEALS}/:id`, ({ params }) =>
        params.id === 'abc' ? HttpResponse.json({}) : notFound(),
      ),
      http.get(MEALS, ({ request }) => {
        lookup.params = new URL(request.url).searchParams
        return HttpResponse.json({ data: [{ id: 42, documentId: 'abc' }] })
      }),
    )

    await deleteRecipe('42')

    expect(lookup.params?.get('filters[$or][0][id][$eq]')).toBe('42')
    expect(lookup.params?.get('filters[$or][1][documentId][$eq]')).toBe('42')
  })
})
