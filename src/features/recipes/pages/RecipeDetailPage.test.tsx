import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { RecipeDetailPage } from '@/features/recipes/pages/RecipeDetailPage'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const MEALS_URL = 'https://api.mike-le.info/api/meals'

function renderDetail(recipeId: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
    </Routes>,
    { route: `/recipes/${recipeId}` },
  )
}

describe('RecipeDetailPage', () => {
  it('shows the recipe name, stats and tags', async () => {
    server.use(
      http.get(`${MEALS_URL}/r1`, () =>
        HttpResponse.json({
          data: {
            id: 1,
            documentId: 'r1',
            name: 'Tomato soup',
            tags: ['soup'],
            prepTime: 10,
          },
        }),
      ),
    )

    renderDetail('r1')

    expect(
      await screen.findByRole('heading', { name: 'Tomato soup' }),
    ).toBeInTheDocument()
    expect(screen.getByText('soup')).toBeInTheDocument()
    expect(screen.getByText('10m')).toBeInTheDocument()
  })

  it('shows a not-found message with a link back to recipes for an unknown id', async () => {
    server.use(
      http.get(`${MEALS_URL}/missing`, () =>
        HttpResponse.json({ error: { status: 404 } }, { status: 404 }),
      ),
      // The API module falls back to a filtered list lookup, which finds nothing.
      http.get(MEALS_URL, () => HttpResponse.json({ data: [] })),
    )

    renderDetail('missing')

    expect(await screen.findByText(/couldn't find that recipe/i)).toBeVisible()
    expect(
      screen.getByRole('link', { name: /back to recipes/i }),
    ).toHaveAttribute('href', '/recipes')
  })

  it('shows a retry message for a server error and loads the recipe on Try again', async () => {
    let shouldFail = true
    server.use(
      http.get(`${MEALS_URL}/r1`, () =>
        shouldFail
          ? HttpResponse.json({ error: { status: 500 } }, { status: 500 })
          : HttpResponse.json({
              data: { id: 1, documentId: 'r1', name: 'Tomato soup' },
            }),
      ),
    )

    renderDetail('r1')

    expect(await screen.findByText(/couldn't load that recipe/i)).toBeVisible()
    expect(screen.queryByText(/couldn't find that recipe/i)).toBeNull()

    shouldFail = false
    await userEvent.click(screen.getByRole('button', { name: /try again/i }))

    expect(
      await screen.findByRole('heading', { name: 'Tomato soup' }),
    ).toBeInTheDocument()
  })
})
