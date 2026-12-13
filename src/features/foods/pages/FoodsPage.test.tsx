import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { FoodsPage } from './FoodsPage'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const PLACES_URL = 'https://api.mike-le.info/api/places'

describe('FoodsPage', () => {
  it('shows the empty state when no place has dishes', async () => {
    server.use(
      http.get(PLACES_URL, () =>
        HttpResponse.json({
          data: [],
          meta: {
            pagination: { page: 1, pageSize: 100, pageCount: 1, total: 0 },
          },
        }),
      ),
    )
    renderWithProviders(<FoodsPage />)

    expect(
      await screen.findByRole('heading', { name: 'No foods yet' }),
    ).toBeInTheDocument()
  })

  it('shows an alert with a retry button when loading fails', async () => {
    server.use(
      http.get(PLACES_URL, () => new HttpResponse(null, { status: 500 })),
    )
    renderWithProviders(<FoodsPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "We couldn't fetch the foods",
    )
    expect(
      screen.getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
  })

  it('shows a loading skeleton while the foods load', () => {
    server.use(http.get(PLACES_URL, () => new Promise(() => {})))
    renderWithProviders(<FoodsPage />)

    expect(
      screen.getByRole('status', { name: 'Loading foods' }),
    ).toBeInTheDocument()
  })
})
