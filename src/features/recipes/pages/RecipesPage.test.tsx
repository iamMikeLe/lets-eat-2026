import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { RecipesPage } from '@/features/recipes/pages/RecipesPage'
import { exportRecipesToPdf } from '@/features/recipes/pdf'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

// The export builds a real PDF; the page only needs to react to its outcome.
vi.mock('@/features/recipes/pdf', () => ({
  fetchAllRecipes: vi.fn().mockResolvedValue([]),
  exportRecipesToPdf: vi.fn(),
}))

const MEALS_URL = 'https://api.mike-le.info/api/meals'

const emptyList = {
  data: [],
  meta: { pagination: { page: 1, pageSize: 6, pageCount: 1, total: 0 } },
}

const soup = { id: 1, documentId: 'r1', name: 'Tomato soup', tags: ['soup'] }

beforeEach(() => {
  // jsdom has no IntersectionObserver; the page uses one for infinite scroll.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})

describe('RecipesPage', () => {
  it('tells a guest to log in, not to create a recipe', async () => {
    server.use(http.get(MEALS_URL, () => HttpResponse.json(emptyList)))

    renderWithProviders(<RecipesPage />)

    expect(await screen.findByText('No recipes yet')).toBeInTheDocument()
    expect(screen.getByText(/log in to add the first one/i)).toBeInTheDocument()
    expect(screen.queryByText(/create your first/i)).not.toBeInTheDocument()
  })

  it('refetches the recipes when Try again is clicked after a failed load', async () => {
    let listRequests = 0
    server.use(
      http.get(MEALS_URL, ({ request }) => {
        const pageSize = new URL(request.url).searchParams.get(
          'pagination[pageSize]',
        )
        if (pageSize === '6') {
          listRequests += 1
          if (listRequests === 1) {
            return HttpResponse.json({ error: 'boom' }, { status: 500 })
          }
        }
        return HttpResponse.json({
          data: [soup],
          meta: {
            pagination: { page: 1, pageSize: 6, pageCount: 1, total: 1 },
          },
        })
      }),
    )
    const user = userEvent.setup()

    renderWithProviders(<RecipesPage />)

    expect(
      await screen.findByText(/couldn't fetch the recipes/i),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Tomato soup')).toBeInTheDocument()
  })

  it('shows a message when the PDF export fails', async () => {
    server.use(http.get(MEALS_URL, () => HttpResponse.json(emptyList)))
    const user = userEvent.setup()
    vi.mocked(exportRecipesToPdf).mockRejectedValueOnce(
      new Error('Could not load the font Fraunces'),
    )
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    renderWithProviders(<RecipesPage />)
    await user.click(
      await screen.findByRole('button', { name: 'Export PDF of all recipes' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /couldn't export the recipes/i,
    )
    consoleError.mockRestore()
  })
})
