import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AppRouter } from '@/routes'
import { setAuthToken } from '@/shared/auth/token'
import { buildValidTestToken } from '@/test/jwt'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const emptyList = {
  data: [],
  meta: { pagination: { page: 1, pageSize: 6, pageCount: 1, total: 0 } },
}

function mockApi() {
  server.use(
    http.get('https://api.mike-le.info/api/*', () =>
      HttpResponse.json(emptyList),
    ),
  )
}

describe('AppShell', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the navigation on a recipe detail route', () => {
    mockApi()

    renderWithProviders(<AppRouter />, { route: '/recipes/abc' })

    const navigations = screen.getAllByRole('navigation')
    expect(navigations.length).toBeGreaterThan(0)
    for (const navigation of navigations) {
      expect(
        within(navigation).getByRole('link', { name: 'Places' }),
      ).toHaveAttribute('href', '/places')
    }
  })

  it('links Add to the new-place form in the places section', () => {
    mockApi()
    setAuthToken(buildValidTestToken())

    renderWithProviders(<AppRouter />, { route: '/places' })

    const addLinks = screen.getAllByRole('link', { name: 'Add place' })
    expect(addLinks.length).toBeGreaterThan(0)
    for (const link of addLinks) {
      expect(link).toHaveAttribute('href', '/places/new')
    }
  })

  it('shows no Add link to a guest', () => {
    mockApi()

    renderWithProviders(<AppRouter />, { route: '/places' })

    expect(screen.queryByRole('link', { name: /^Add/ })).not.toBeInTheDocument()
  })
})
