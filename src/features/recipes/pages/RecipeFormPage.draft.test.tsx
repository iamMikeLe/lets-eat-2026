import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { RecipeFormPage } from '@/features/recipes/pages/RecipeFormPage'
import { clearAuthToken } from '@/shared/auth/token'
import { buildValidTestToken } from '@/test/jwt'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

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
    await user.type(screen.getByPlaceholderText('Meal name'), 'Plain rice')

    act(() => clearAuthToken())
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    first.unmount()

    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    renderProtectedForm('/recipes/new')

    expect(screen.getByPlaceholderText('Meal name')).toHaveValue('Plain rice')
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

    const nameInput = await screen.findByPlaceholderText('Meal name')
    await waitFor(() => expect(nameInput).toHaveValue('Draft soup'))
    expect(screen.getByText(NOTICE)).toBeInTheDocument()
  })

  it('does not keep a draft after cancel', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    const user = userEvent.setup()

    renderProtectedForm('/recipes/new')
    await user.type(screen.getByPlaceholderText('Meal name'), 'Plain rice')
    expect(window.sessionStorage.length).toBe(1)

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(window.sessionStorage.length).toBe(0)
  })
})
