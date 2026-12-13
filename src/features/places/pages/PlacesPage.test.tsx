import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { PlacesPage } from './PlacesPage'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const API = 'https://api.mike-le.info/api'

const emptyList = {
  data: [],
  meta: { pagination: { page: 1, pageSize: 6, pageCount: 1, total: 0 } },
}

beforeAll(() => {
  // jsdom has no IntersectionObserver; the page uses one for infinite scroll.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})

describe('PlacesPage', () => {
  it('shows a guest the guest empty state without an add button', async () => {
    server.use(http.get(`${API}/places`, () => HttpResponse.json(emptyList)))
    renderWithProviders(<PlacesPage />)

    expect(
      await screen.findByRole('heading', { name: 'No places to show yet' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Add a place' }),
    ).not.toBeInTheDocument()
  })

  it('refetches the list when Try again is clicked after a failure', async () => {
    let shouldFail = true
    server.use(
      http.get(`${API}/places`, () =>
        shouldFail
          ? new HttpResponse(null, { status: 500 })
          : HttpResponse.json(emptyList),
      ),
    )
    const user = userEvent.setup()
    renderWithProviders(<PlacesPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "We couldn't fetch the places",
    )

    shouldFail = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('heading', { name: 'No places to show yet' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows a loading skeleton while the places load', () => {
    server.use(http.get(`${API}/places`, () => new Promise(() => {})))
    renderWithProviders(<PlacesPage />)

    expect(
      screen.getByRole('status', { name: 'Loading places' }),
    ).toBeInTheDocument()
  })
})
