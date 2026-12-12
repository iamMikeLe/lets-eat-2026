import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { PlaceFormPage } from '@/features/places/pages/PlaceFormPage'
import { RecipeFormPage } from '@/features/recipes/pages/RecipeFormPage'
import { clearAuthToken } from '@/shared/auth/token'
import { buildValidTestToken } from '@/test/jwt'
import { renderWithProviders } from '@/test/render'

// jsdom cannot decode images, so compression is replaced by a pass-through.
vi.mock('@/shared/lib/compressImage', () => ({
  compressImage: (file: File) => Promise.resolve(file),
}))

const TOKEN_KEY = 'lets-eat-auth-token'
const NOTICE = 'Your draft was restored, please submit again.'

const forms = [
  {
    name: 'recipe',
    route: '/recipes/new',
    photoLabel: 'Photo',
    Page: RecipeFormPage,
  },
  {
    name: 'place',
    route: '/places/new',
    photoLabel: 'Cover photo',
    Page: PlaceFormPage,
  },
]

describe.each(forms)('$name form draft after removing a photo', (form) => {
  it('does not ask for the photo again after the session expires', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    // jsdom has no object URLs; the photo preview needs them.
    URL.createObjectURL = () => 'blob:photo'
    URL.revokeObjectURL = () => undefined
    const user = userEvent.setup()
    const renderForm = () =>
      renderWithProviders(
        <Routes>
          <Route path="/auth" element={<p>Login page</p>} />
          <Route
            path={form.route}
            element={
              <RequireAuth>
                <form.Page />
              </RequireAuth>
            }
          />
        </Routes>,
        { route: form.route },
      )

    const first = renderForm()
    await user.type(screen.getByLabelText('Name'), 'Plain')
    await user.upload(
      screen.getByLabelText(form.photoLabel),
      new File(['pixels'], 'photo.png', { type: 'image/png' }),
    )
    await waitFor(() => expect(window.sessionStorage.length).toBe(1))
    await user.click(
      await screen.findByRole('button', { name: 'Remove image' }),
    )

    act(() => clearAuthToken())
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    first.unmount()

    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    renderForm()

    expect(screen.getByText(NOTICE)).toBeInTheDocument()
  })
})
