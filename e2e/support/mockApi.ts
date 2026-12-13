import type { BrowserContext, Route } from '@playwright/test'

import { buildTestToken } from './token'

// The real API host. No request to it may leave the browser during a test.
const API_HOST = 'api.mike-le.info'

type MockRecipe = { id: number; documentId: string; name: string } & Record<
  string,
  unknown
>

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type',
  'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

const SEED_RECIPES: MockRecipe[] = [
  {
    id: 1,
    documentId: 'tomato-soup',
    name: 'Tomato soup',
    description: 'Roasted tomatoes and basil',
    tags: ['soup'],
    rating: 4,
  },
  {
    id: 2,
    documentId: 'pancakes',
    name: 'Pancakes',
    description: 'Thick and fluffy',
    tags: ['breakfast'],
    rating: 5,
  },
]

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    headers: CORS_HEADERS,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })
}

function pagination(total: number) {
  return { page: 1, pageSize: 100, pageCount: 1, total }
}

// Answers every Strapi call the smoke tests make with fixed data. Anything else aimed at the
// API host is recorded in `unmocked`, answered with an error, and fails the test.
export async function mockApi(context: BrowserContext) {
  const recipes = [...SEED_RECIPES]
  const unmocked: string[] = []
  const state = { loginAccepted: true, saveExpired: false }

  // Routes added later win, so this catch-all runs only when nothing below matches.
  await context.route(`**://${API_HOST}/**`, (route) => {
    const request = route.request()
    unmocked.push(`${request.method()} ${request.url()}`)
    return route.abort('failed')
  })

  await context.route(`**://${API_HOST}/api/**`, (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    const method = request.method()

    if (method === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: CORS_HEADERS })
    }

    if (method === 'POST' && pathname === '/api/auth/local') {
      return state.loginAccepted
        ? json(route, { jwt: buildTestToken(), user: { id: 1 } })
        : json(route, { error: { message: 'Invalid identifier' } }, 400)
    }

    if (method === 'GET' && pathname === '/api/meals') {
      return json(route, {
        data: recipes,
        meta: { pagination: pagination(recipes.length) },
      })
    }

    if (method === 'POST' && pathname === '/api/meals') {
      if (state.saveExpired) {
        state.saveExpired = false
        return json(route, { error: { message: 'Unauthorized' } }, 401)
      }
      const created: MockRecipe = {
        id: recipes.length + 1,
        documentId: `recipe-${recipes.length + 1}`,
        ...request.postDataJSON().data,
      }
      recipes.push(created)
      return json(route, { data: created })
    }

    const recipeId = pathname.match(/^\/api\/meals\/([^/]+)$/)?.[1]
    const recipe = recipes.find((item) => item.documentId === recipeId)
    if (method === 'GET' && recipe) {
      return json(route, { data: recipe })
    }

    unmocked.push(`${method} ${request.url()}`)
    return route.abort('failed')
  })

  return {
    rejectLogin() {
      state.loginAccepted = false
    },
    // The next save is answered with 401, as if the login had expired while the form was open.
    expireSessionOnSave() {
      state.saveExpired = true
    },
    unmocked,
  }
}

export type MockApi = Awaited<ReturnType<typeof mockApi>>
