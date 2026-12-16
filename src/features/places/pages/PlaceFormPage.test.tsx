import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { PlaceFormPage } from './PlaceFormPage'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { buildValidTestToken } from '@/test/jwt'
import { applyCrop } from '@/test/applyCrop'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

// jsdom has no canvas, so cropping is replaced by a pass-through.
vi.mock('@/shared/lib/compressImage', () => import('@/test/cropImageMock'))

const API = 'https://api.mike-le.info/api'

const existingPlace = {
  data: {
    id: 1,
    documentId: 'abc',
    name: 'Old Noodle House',
    city: 'Hanoi',
    tags: ['noodles', 'cheap'],
    rating: 4,
    isFavorite: false,
    placeMeals: [],
  },
}

function renderEditForm() {
  return renderWithProviders(
    <Routes>
      <Route path="/places/:placeId/edit" element={<PlaceFormPage />} />
      <Route path="/places/:placeId" element={<p>Place detail</p>} />
    </Routes>,
    { route: '/places/abc/edit' },
  )
}

describe('PlaceFormPage', () => {
  it('loads an existing place and saves the changes', async () => {
    let savedBody: unknown
    server.use(
      http.get(`${API}/places/abc`, () => HttpResponse.json(existingPlace)),
      http.put(`${API}/places/abc`, async ({ request }) => {
        savedBody = await request.json()
        return HttpResponse.json(existingPlace)
      }),
    )
    const user = userEvent.setup()
    renderEditForm()

    const nameInput = await screen.findByLabelText('Name')
    await waitFor(() => expect(nameInput).toHaveValue('Old Noodle House'))
    expect(screen.getByLabelText('City')).toHaveValue('Hanoi')
    expect(screen.getByLabelText('Tags')).toHaveValue('noodles, cheap')

    await user.clear(nameInput)
    await user.type(nameInput, 'New Noodle House')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Place detail')).toBeInTheDocument()
    expect(savedBody).toMatchObject({
      data: {
        name: 'New Noodle House',
        city: 'Hanoi',
        tags: ['noodles', 'cheap'],
      },
    })
  })

  it('shows an error and keeps the form values when the image upload fails', async () => {
    let wasSaved = false
    server.use(
      http.get(`${API}/places/abc`, () => HttpResponse.json(existingPlace)),
      http.post(`${API}/upload/`, () => HttpResponse.json({}, { status: 500 })),
      http.put(`${API}/places/abc`, () => {
        wasSaved = true
        return HttpResponse.json(existingPlace)
      }),
    )
    const user = userEvent.setup()
    renderEditForm()

    const nameInput = await screen.findByLabelText('Name')
    await waitFor(() => expect(nameInput).toHaveValue('Old Noodle House'))
    await user.type(nameInput, ' II')

    await user.upload(
      screen.getByLabelText('Cover photo'),
      new File(['pixels'], 'cover.png', { type: 'image/png' }),
    )
    await applyCrop(user)
    await screen.findByAltText('Place preview')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByText('Image upload failed. Please try again.'),
    ).toBeInTheDocument()
    expect(nameInput).toHaveValue('Old Noodle House II')
    expect(wasSaved).toBe(false)
  })

  it('sends null for cleared optional fields and leaves out fields the form does not show', async () => {
    let savedBody: unknown
    server.use(
      http.get(`${API}/places/abc`, () => HttpResponse.json(existingPlace)),
      http.put(`${API}/places/abc`, async ({ request }) => {
        savedBody = await request.json()
        return HttpResponse.json(existingPlace)
      }),
    )
    const user = userEvent.setup()
    renderEditForm()

    const cityInput = await screen.findByLabelText('City')
    await waitFor(() => expect(cityInput).toHaveValue('Hanoi'))
    await user.clear(cityInput)
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Place detail')).toBeInTheDocument()
    expect(savedBody).toMatchObject({
      data: {
        city: null,
        address: null,
        country: null,
        description: null,
        visitedAt: null,
        priceLevel: null,
      },
    })
    expect(JSON.stringify(savedBody)).not.toMatch(/isFavorite|placeMeals/)
  })

  it('creates a place with empty optional fields', async () => {
    let createdBody: unknown
    server.use(
      http.post(`${API}/places`, async ({ request }) => {
        createdBody = await request.json()
        return HttpResponse.json(existingPlace)
      }),
    )
    const user = userEvent.setup()

    renderWithProviders(
      <Routes>
        <Route path="/places/new" element={<PlaceFormPage />} />
        <Route path="/places/:placeId" element={<p>Place detail</p>} />
      </Routes>,
      { route: '/places/new' },
    )

    await user.type(screen.getByLabelText('Name'), 'Corner Cafe')
    await user.click(screen.getByRole('button', { name: 'Add place' }))

    expect(await screen.findByText('Place detail')).toBeInTheDocument()
    expect(createdBody).toMatchObject({
      data: { name: 'Corner Cafe', tags: [], rating: 0, isFavorite: false },
    })
  })

  it('saves a draft and goes to login when the session expired, then restores the draft', async () => {
    window.localStorage.setItem('lets-eat-auth-token', buildValidTestToken())
    server.use(
      http.post(`${API}/places`, () => new HttpResponse(null, { status: 401 })),
    )
    const user = userEvent.setup()

    const renderCreateForm = () =>
      renderWithProviders(
        <Routes>
          <Route path="/auth" element={<p>Login page</p>} />
          <Route
            path="/places/new"
            element={
              <RequireAuth>
                <PlaceFormPage />
              </RequireAuth>
            }
          />
        </Routes>,
        { route: '/places/new' },
      )

    const first = renderCreateForm()
    await user.type(screen.getByLabelText('Name'), 'Corner Cafe')
    await user.click(screen.getByRole('button', { name: 'Add place' }))

    expect(await screen.findByText('Login page')).toBeInTheDocument()
    expect(window.localStorage.getItem('lets-eat-auth-token')).toBeNull()
    first.unmount()

    window.localStorage.setItem('lets-eat-auth-token', buildValidTestToken())
    renderCreateForm()

    expect(screen.getByLabelText('Name')).toHaveValue('Corner Cafe')
    expect(
      screen.getByText('Your draft was restored, please submit again.'),
    ).toBeInTheDocument()
  })

  it('shows an error without leaving the form for a 403 with a valid session', async () => {
    window.localStorage.setItem('lets-eat-auth-token', buildValidTestToken())
    server.use(
      http.post(`${API}/places`, () => new HttpResponse(null, { status: 403 })),
    )
    const user = userEvent.setup()

    renderWithProviders(
      <Routes>
        <Route path="/auth" element={<p>Login page</p>} />
        <Route path="/places/new" element={<PlaceFormPage />} />
      </Routes>,
      { route: '/places/new' },
    )

    await user.type(screen.getByLabelText('Name'), 'Corner Cafe')
    await user.click(screen.getByRole('button', { name: 'Add place' }))

    expect(
      await screen.findByText('Could not save. Please try again.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Login page')).not.toBeInTheDocument()
    expect(window.localStorage.getItem('lets-eat-auth-token')).not.toBeNull()
  })

  it('shows the name error next to the labelled name field', async () => {
    const user = userEvent.setup()

    renderWithProviders(
      <Routes>
        <Route path="/places/new" element={<PlaceFormPage />} />
      </Routes>,
      { route: '/places/new' },
    )

    await user.click(screen.getByRole('button', { name: 'Add place' }))

    const nameInput = screen.getByLabelText('Name')
    const error = await screen.findByText('Name must be at least 2 characters')
    expect(nameInput).toBeInvalid()
    expect(nameInput).toHaveAccessibleDescription(
      'Name must be at least 2 characters',
    )
    expect(error).toHaveClass('text-destructive')
  })
})
