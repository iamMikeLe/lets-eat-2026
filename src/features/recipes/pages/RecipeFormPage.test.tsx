import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { RecipeFormPage } from '@/features/recipes/pages/RecipeFormPage'
import { buildValidTestToken } from '@/test/jwt'
import { applyCrop } from '@/test/applyCrop'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

// jsdom has no canvas, so cropping is replaced by a pass-through.
vi.mock('@/shared/lib/compressImage', () => import('@/test/cropImageMock'))

const MEALS_URL = 'https://api.mike-le.info/api/meals'

const existingRecipe = {
  id: 1,
  documentId: 'r1',
  name: 'Tomato soup',
  description: 'Warm and simple',
  tags: ['soup', 'easy'],
  prepTime: 10,
  cookTime: 20,
  servings: 4,
}

function renderEditForm() {
  return renderWithProviders(
    <Routes>
      <Route path="/recipes/:recipeId/edit" element={<RecipeFormPage />} />
      <Route path="/recipes/:recipeId" element={<p>Recipe detail page</p>} />
    </Routes>,
    { route: '/recipes/r1/edit' },
  )
}

describe('RecipeFormPage', () => {
  it('loads the recipe values and saves the changes', async () => {
    let savedBody: unknown
    server.use(
      http.get(`${MEALS_URL}/r1`, () =>
        HttpResponse.json({ data: existingRecipe }),
      ),
      http.put(`${MEALS_URL}/r1`, async ({ request }) => {
        savedBody = await request.json()
        return HttpResponse.json({ data: existingRecipe })
      }),
    )
    const user = userEvent.setup()

    renderEditForm()

    const nameInput = await screen.findByLabelText('Name')
    await waitFor(() => expect(nameInput).toHaveValue('Tomato soup'))
    expect(screen.getByLabelText('Tags')).toHaveValue('soup, easy')
    expect(screen.getByLabelText('Servings')).toHaveValue(4)

    await user.clear(nameInput)
    await user.type(nameInput, 'Tomato basil soup')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Recipe detail page')).toBeInTheDocument()
    expect(savedBody).toMatchObject({
      data: { name: 'Tomato basil soup', tags: ['soup', 'easy'], servings: 4 },
    })
  })

  it('shows an error and keeps the form values when the image upload fails', async () => {
    let wasRecipeSaved = false
    server.use(
      http.get(`${MEALS_URL}/r1`, () =>
        HttpResponse.json({ data: existingRecipe }),
      ),
      http.put(`${MEALS_URL}/r1`, () => {
        wasRecipeSaved = true
        return HttpResponse.json({ data: existingRecipe })
      }),
      http.post(
        'https://api.mike-le.info/api/upload/',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    const user = userEvent.setup()

    renderEditForm()

    const nameInput = await screen.findByLabelText('Name')
    await waitFor(() => expect(nameInput).toHaveValue('Tomato soup'))
    await user.type(nameInput, ' deluxe')

    const imageInput = screen.getByLabelText('Photo')
    await user.upload(
      imageInput,
      new File(['pixels'], 'soup.png', { type: 'image/png' }),
    )
    await applyCrop(user)
    await screen.findByAltText('Meal preview')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByText('Image upload failed. Please try again.'),
    ).toBeInTheDocument()
    expect(nameInput).toHaveValue('Tomato soup deluxe')
    expect(wasRecipeSaved).toBe(false)
    expect(screen.queryByText('Recipe detail page')).not.toBeInTheDocument()
  })

  it('sends null for cleared optional fields and leaves out fields the form does not show', async () => {
    let savedBody: unknown
    server.use(
      http.get(`${MEALS_URL}/r1`, () =>
        HttpResponse.json({ data: existingRecipe }),
      ),
      http.put(`${MEALS_URL}/r1`, async ({ request }) => {
        savedBody = await request.json()
        return HttpResponse.json({ data: existingRecipe })
      }),
    )
    const user = userEvent.setup()

    renderEditForm()

    const descriptionInput = await screen.findByLabelText('Description')
    await waitFor(() => expect(descriptionInput).toHaveValue('Warm and simple'))
    await user.clear(descriptionInput)
    await user.clear(screen.getByLabelText('Prep time (min)'))
    await user.clear(screen.getByLabelText('Cook time (min)'))
    await user.clear(screen.getByLabelText('Servings'))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Recipe detail page')).toBeInTheDocument()
    expect(savedBody).toMatchObject({
      data: {
        description: null,
        prepTime: null,
        cookTime: null,
        servings: null,
      },
    })
    expect(savedBody).not.toMatchObject({ data: { ingredients: [] } })
    expect(JSON.stringify(savedBody)).not.toMatch(
      /ingredients|instructions|isFavorite/,
    )
  })

  it('creates a recipe with empty optional fields', async () => {
    let createdBody: unknown
    server.use(
      http.post(MEALS_URL, async ({ request }) => {
        createdBody = await request.json()
        return HttpResponse.json({ data: { ...existingRecipe, id: 2 } })
      }),
    )
    const user = userEvent.setup()

    renderWithProviders(
      <Routes>
        <Route path="/recipes/new" element={<RecipeFormPage />} />
        <Route path="/recipes/:recipeId" element={<p>Recipe detail page</p>} />
      </Routes>,
      { route: '/recipes/new' },
    )

    await user.type(screen.getByLabelText('Name'), 'Plain rice')
    await user.click(screen.getByRole('button', { name: 'Create recipe' }))

    expect(await screen.findByText('Recipe detail page')).toBeInTheDocument()
    expect(createdBody).toMatchObject({
      data: { name: 'Plain rice', tags: [], rating: 0, isFavorite: false },
    })
  })

  it('saves a draft and goes to login when the session expired, then restores the draft', async () => {
    window.localStorage.setItem('lets-eat-auth-token', buildValidTestToken())
    server.use(
      http.post(MEALS_URL, () => new HttpResponse(null, { status: 401 })),
    )
    const user = userEvent.setup()

    const renderCreateForm = () =>
      renderWithProviders(
        <Routes>
          <Route path="/auth" element={<p>Login page</p>} />
          <Route
            path="/recipes/new"
            element={
              <RequireAuth>
                <RecipeFormPage />
              </RequireAuth>
            }
          />
        </Routes>,
        { route: '/recipes/new' },
      )

    const first = renderCreateForm()
    await user.type(screen.getByLabelText('Name'), 'Plain rice')
    await user.click(screen.getByRole('button', { name: 'Create recipe' }))

    expect(await screen.findByText('Login page')).toBeInTheDocument()
    expect(window.localStorage.getItem('lets-eat-auth-token')).toBeNull()
    first.unmount()

    window.localStorage.setItem('lets-eat-auth-token', buildValidTestToken())
    renderCreateForm()

    expect(screen.getByLabelText('Name')).toHaveValue('Plain rice')
    expect(
      screen.getByText('Your draft was restored, please submit again.'),
    ).toBeInTheDocument()
  })

  it('shows the name error next to the labelled name field', async () => {
    const user = userEvent.setup()

    renderWithProviders(
      <Routes>
        <Route path="/recipes/new" element={<RecipeFormPage />} />
      </Routes>,
      { route: '/recipes/new' },
    )

    await user.click(screen.getByRole('button', { name: 'Create recipe' }))

    const nameInput = screen.getByLabelText('Name')
    const error = await screen.findByText('Name must be at least 3 characters')
    expect(nameInput).toBeInvalid()
    expect(nameInput).toHaveAccessibleDescription(
      'Name must be at least 3 characters',
    )
    expect(error).toHaveClass('text-destructive')
  })

  it('shows an error without leaving the form for a 403 with a valid session', async () => {
    window.localStorage.setItem('lets-eat-auth-token', buildValidTestToken())
    server.use(
      http.post(MEALS_URL, () => new HttpResponse(null, { status: 403 })),
    )
    const user = userEvent.setup()

    renderWithProviders(
      <Routes>
        <Route path="/auth" element={<p>Login page</p>} />
        <Route path="/recipes/new" element={<RecipeFormPage />} />
      </Routes>,
      { route: '/recipes/new' },
    )

    await user.type(screen.getByLabelText('Name'), 'Plain rice')
    await user.click(screen.getByRole('button', { name: 'Create recipe' }))

    expect(
      await screen.findByText('Could not save. Please try again.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Login page')).not.toBeInTheDocument()
    expect(window.localStorage.getItem('lets-eat-auth-token')).not.toBeNull()
  })
})
