import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { RecipeDetailPage } from '@/features/recipes/pages/RecipeDetailPage'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const MEALS_URL = 'https://api.mike-le.info/api/meals'

// The stats are a definition list: the nth term pairs with the nth definition.
function ratingValue() {
  const terms = screen.getAllByRole('term')
  const index = terms.findIndex((term) => term.textContent === 'Rating')
  return screen.getAllByRole('definition')[index]
}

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

  it('shows a dash instead of 0.0 for an unrated recipe, and the rating once set', async () => {
    server.use(
      http.get(`${MEALS_URL}/r1`, () =>
        HttpResponse.json({
          data: { id: 1, documentId: 'r1', name: 'Unrated soup', rating: 0 },
        }),
      ),
      http.get(`${MEALS_URL}/r2`, () =>
        HttpResponse.json({
          data: { id: 2, documentId: 'r2', name: 'Rated soup', rating: 4.5 },
        }),
      ),
    )

    const { unmount } = renderDetail('r1')
    await screen.findByRole('heading', { name: 'Unrated soup' })
    expect(screen.queryByText('0.0')).toBeNull()
    expect(screen.getByRole('term', { name: 'Rating' })).toBeInTheDocument()
    expect(ratingValue()).toHaveTextContent('—')
    unmount()

    renderDetail('r2')
    await screen.findByRole('heading', { name: 'Rated soup' })
    expect(ratingValue()).toHaveTextContent('4.5')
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
