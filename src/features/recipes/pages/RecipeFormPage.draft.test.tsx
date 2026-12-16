import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { RecipeFormPage } from '@/features/recipes/pages/RecipeFormPage'
import { clearAuthToken } from '@/shared/auth/token'
import { buildValidTestToken } from '@/test/jwt'
import { applyCrop } from '@/test/applyCrop'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

// jsdom has no canvas, so cropping is replaced by a pass-through.
vi.mock('@/shared/lib/compressImage', () => import('@/test/cropImageMock'))

const TOKEN_KEY = 'lets-eat-auth-token'
const MEALS_URL = 'https://api.mike-le.info/api/meals'
const NOTICE = 'Your draft was restored, please submit again.'

function renderProtectedForm(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/auth" element={<p>Login page</p>} />
      <Route path="/recipes" element={<p>Recipes list</p>} />
      <Route
        path="/recipes/new"
        element={
          <RequireAuth>
            <RecipeFormPage />
          </RequireAuth>
        }
      />
      <Route
        path="/recipes/:recipeId/edit"
        element={
          <RequireAuth>
            <RecipeFormPage />
          </RequireAuth>
        }
      />
    </Routes>,
    { route },
  )
}

describe('RecipeFormPage draft', () => {
  it('keeps what was typed when the session expires before submitting', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    const user = userEvent.setup()

    const first = renderProtectedForm('/recipes/new')
    await user.type(screen.getByLabelText('Name'), 'Plain rice')

    act(() => clearAuthToken())
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    first.unmount()

    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    renderProtectedForm('/recipes/new')

    expect(screen.getByLabelText('Name')).toHaveValue('Plain rice')
    expect(screen.getByText(NOTICE)).toBeInTheDocument()
  })

  it('shows the draft instead of the loaded recipe on an edit page', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    window.sessionStorage.setItem(
      'lets-eat-draft:/recipes/r1/edit',
      JSON.stringify({ values: { name: 'Draft soup' }, hadPhoto: false }),
    )
    server.use(
      http.get(`${MEALS_URL}/r1`, () =>
        HttpResponse.json({
          data: { id: 1, documentId: 'r1', name: 'Tomato soup', tags: [] },
        }),
      ),
    )

    renderProtectedForm('/recipes/r1/edit')

    const nameInput = await screen.findByLabelText('Name')
    await waitFor(() => expect(nameInput).toHaveValue('Draft soup'))
    expect(screen.getByText(NOTICE)).toBeInTheDocument()
  })

  it('does not keep a draft after cancel', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    const user = userEvent.setup()

    renderProtectedForm('/recipes/new')
    await user.type(screen.getByLabelText('Name'), 'Plain rice')
    expect(window.sessionStorage.length).toBe(1)

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(window.sessionStorage.length).toBe(0)
  })

  it('starts empty with no notice after the user leaves the form while logged in', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    const user = userEvent.setup()

    const first = renderProtectedForm('/recipes/new')
    await user.type(screen.getByLabelText('Name'), 'Plain rice')
    first.unmount()

    renderProtectedForm('/recipes/new')

    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
  })

  it('shows the server data and no notice on an edit page after leaving it', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    server.use(
      http.get(`${MEALS_URL}/r1`, () =>
        HttpResponse.json({
          data: { id: 1, documentId: 'r1', name: 'Tomato soup', tags: [] },
        }),
      ),
    )
    const user = userEvent.setup()

    const first = renderProtectedForm('/recipes/r1/edit')
    const nameInput = await screen.findByLabelText('Name')
    await waitFor(() => expect(nameInput).toHaveValue('Tomato soup'))
    await user.type(nameInput, ' deluxe')
    first.unmount()

    renderProtectedForm('/recipes/r1/edit')

    const reopened = await screen.findByLabelText('Name')
    await waitFor(() => expect(reopened).toHaveValue('Tomato soup'))
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
  })

  it('asks to choose the photo again when only a photo was selected before the session expired', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    const user = userEvent.setup()

    const first = renderProtectedForm('/recipes/new')
    const imageInput = screen.getByLabelText('Photo')
    await user.upload(
      imageInput,
      new File(['pixels'], 'rice.png', { type: 'image/png' }),
    )
    await applyCrop(user)
    await waitFor(() => expect(window.sessionStorage.length).toBe(1))

    act(() => clearAuthToken())
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    first.unmount()

    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    renderProtectedForm('/recipes/new')

    expect(
      screen.getByText(`${NOTICE} Choose the photo again.`),
    ).toBeInTheDocument()
  })

  it('clears the draft once the recipe is saved, even if deleting the old image fails', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    server.use(
      http.get(`${MEALS_URL}/r1`, () =>
        HttpResponse.json({
          data: {
            id: 1,
            documentId: 'r1',
            name: 'Tomato soup',
            tags: [],
            imageUrl: 'https://api.mike-le.info/uploads/old.png',
          },
        }),
      ),
      http.post('https://api.mike-le.info/api/upload/', () =>
        HttpResponse.json([{ id: 5, url: '/uploads/new.png' }]),
      ),
      http.put(`${MEALS_URL}/r1`, () =>
        HttpResponse.json({ data: { id: 1, documentId: 'r1', name: 'x' } }),
      ),
      http.get(
        'https://api.mike-le.info/api/upload/files',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    const user = userEvent.setup()

    renderProtectedForm('/recipes/r1/edit')
    const nameInput = await screen.findByLabelText('Name')
    await waitFor(() => expect(nameInput).toHaveValue('Tomato soup'))
    await user.type(nameInput, ' deluxe')
    const imageInput = screen.getByLabelText('Photo')
    await user.upload(
      imageInput,
      new File(['pixels'], 'new.png', { type: 'image/png' }),
    )
    await applyCrop(user)
    await screen.findByAltText('Meal preview')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByText(/old image could not be deleted/),
    ).toBeInTheDocument()
    expect(window.sessionStorage.length).toBe(0)
  })

  describe('with a removed photo', () => {
    // jsdom has no object URLs; the photo preview needs them.
    const originalCreateObjectUrl = URL.createObjectURL
    const originalRevokeObjectUrl = URL.revokeObjectURL
    beforeEach(() => {
      URL.createObjectURL = () => 'blob:photo'
      URL.revokeObjectURL = () => undefined
    })
    afterEach(() => {
      URL.createObjectURL = originalCreateObjectUrl
      URL.revokeObjectURL = originalRevokeObjectUrl
    })

    it('does not ask for the photo again when it was removed before the session expired', async () => {
      window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
      const user = userEvent.setup()

      const first = renderProtectedForm('/recipes/new')
      await user.type(screen.getByLabelText('Name'), 'Plain rice')
      await user.upload(
        screen.getByLabelText('Photo'),
        new File(['pixels'], 'rice.png', { type: 'image/png' }),
      )
      await applyCrop(user)
      await user.click(
        await screen.findByRole('button', { name: 'Remove image' }),
      )

      act(() => clearAuthToken())
      expect(await screen.findByText('Login page')).toBeInTheDocument()
      first.unmount()

      window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
      renderProtectedForm('/recipes/new')

      expect(screen.getByText(NOTICE)).toBeInTheDocument()
    })
  })
})
