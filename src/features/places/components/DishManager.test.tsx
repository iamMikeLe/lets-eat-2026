import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildValidTestToken } from '@/test/jwt'
import { server } from '@/test/server'

import { DishForm } from './DishForm'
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

describe('DishForm', () => {
  it('points each label at its own input when two forms are open', async () => {
    const user = userEvent.setup()
    renderWithQuery(
      <>
        <DishForm
          submitLabel="Add dish"
          isSubmitting={false}
          onCancel={() => {}}
          onSubmit={() => {}}
        />
        <DishForm
          initialValues={{ description: 'Ramen', rating: 4 }}
          submitLabel="Save"
          isSubmitting={false}
          onCancel={() => {}}
          onSubmit={() => {}}
        />
      </>,
    )

    const names = screen.getAllByLabelText('Dish name')
    const ratings = screen.getAllByLabelText('Rating (1-5)')
    expect(names).toHaveLength(2)
    expect(names[0]).not.toBe(names[1])
    await user.click(screen.getAllByText('Dish name')[1])
    expect(names[1]).toHaveFocus()
    await user.click(screen.getAllByText('Rating (1-5)')[0])
    expect(ratings[0]).toHaveFocus()
  })

  it('shows the name and rating messages', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    renderWithQuery(
      <DishForm
        submitLabel="Add dish"
        isSubmitting={false}
        onCancel={() => {}}
        onSubmit={onSubmit}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add dish' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dish name is required.',
    )

    await user.type(screen.getByLabelText('Dish name'), 'Ramen')
    await user.type(screen.getByLabelText('Rating (1-5)'), '7')
    await user.click(screen.getByRole('button', { name: 'Add dish' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Rating must be between 1 and 5.',
    )
    expect(screen.getByLabelText('Rating (1-5)')).toBeInvalid()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('DishManager', () => {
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
