import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'

import { PlaceDetailPage } from './PlaceDetailPage'
import { buildValidTestToken } from '@/test/jwt'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const API = 'https://api.mike-le.info/api'

const place = {
  data: {
    id: 1,
    documentId: 'abc',
    name: 'Old Noodle House',
    tags: [],
    rating: 4,
    isFavorite: false,
    placeMeals: [],
  },
}

function renderDetail() {
  return renderWithProviders(
    <Routes>
      <Route path="/places/:placeId" element={<PlaceDetailPage />} />
    </Routes>,
    { route: '/places/abc' },
  )
}

afterEach(() => window.localStorage.clear())

describe('PlaceDetailPage', () => {
  it('shows a labelled error and sends no request for a dish without a name', async () => {
    window.localStorage.setItem('lets-eat-auth-token', buildValidTestToken())
    let dishRequests = 0
    server.use(
      http.get(`${API}/places/abc`, () => HttpResponse.json(place)),
      http.post(`${API}/place-meals`, () => {
        dishRequests += 1
        return HttpResponse.json({ data: {} })
      }),
    )
    const user = userEvent.setup()
    renderDetail()

    await user.click(await screen.findByRole('button', { name: 'Add dish' }))
    await user.click(screen.getByRole('button', { name: 'Add dish' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dish name is required.',
    )
    expect(screen.getByLabelText('Dish name')).toBeInvalid()
    expect(dishRequests).toBe(0)
  })

  it('shows the not-found state when the place does not exist', async () => {
    server.use(
      http.get(
        `${API}/places/abc`,
        () => new HttpResponse(null, { status: 404 }),
      ),
      http.get(`${API}/places`, () => HttpResponse.json({ data: [] })),
    )
    renderDetail()

    expect(
      await screen.findByRole('heading', {
        name: "We couldn't find that place",
      }),
    ).toBeInTheDocument()
  })
})
