import { useQuery } from '@tanstack/react-query'
import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

function Probe() {
  const { pathname } = useLocation()
  const { data, isError } = useQuery({
    queryKey: ['probe'],
    queryFn: async () => {
      const response = await fetch('http://localhost/api/probe')
      if (!response.ok) throw new Error('failed')
      const body: { name: string } = await response.json()
      return body
    },
  })

  return (
    <p>
      {pathname} {isError ? 'error' : (data?.name ?? 'loading')}
    </p>
  )
}

describe('renderWithProviders', () => {
  it('provides the router and React Query, with the API mocked by MSW', async () => {
    server.use(
      http.get('http://localhost/api/probe', () =>
        HttpResponse.json({ name: 'soup' }),
      ),
    )

    renderWithProviders(<Probe />, { route: '/recipes' })

    expect(await screen.findByText('/recipes soup')).toBeInTheDocument()
  })

  it('does not retry a failed request', async () => {
    server.use(
      http.get('http://localhost/api/probe', () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    )

    renderWithProviders(<Probe />)

    expect(await screen.findByText('/ error')).toBeInTheDocument()
  })
})
