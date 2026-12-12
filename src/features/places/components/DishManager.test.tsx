import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildValidTestToken } from '@/test/jwt'
import { server } from '@/test/server'

import { DishManager } from './DishManager'

const API = 'https://api.mike-le.info/api'

function renderWithQuery(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  )
}

afterEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('DishManager', () => {
  it('shows a message in the form when saving a new dish fails', async () => {
    window.localStorage.setItem('lets-eat-auth-token', buildValidTestToken())
    server.use(
      http.post(
        `${API}/place-meals`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    const user = userEvent.setup()
    renderWithQuery(<DishManager placeId="abc" dishes={[]} />)

    await user.click(screen.getByRole('button', { name: 'Add dish' }))
    await user.type(screen.getByLabelText('Dish name'), 'Ramen')
    await user.type(screen.getByLabelText('Rating (1-5)'), '4')
    await user.click(screen.getAllByRole('button', { name: 'Add dish' })[0])

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save the dish. Please try again.',
    )
  })

  it('shows a message next to the dish when delete fails', async () => {
    window.localStorage.setItem('lets-eat-auth-token', buildValidTestToken())
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    server.use(
      http.delete(
        `${API}/place-meals/d1`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    const user = userEvent.setup()
    renderWithQuery(
      <DishManager
        placeId="abc"
        dishes={[{ id: 'd1', description: 'Ramen', rating: 4 }]}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Delete Ramen' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not delete this dish. Please try again.',
    )
  })
})
