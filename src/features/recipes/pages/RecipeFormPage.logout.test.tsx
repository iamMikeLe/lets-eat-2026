import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { RecipeFormPage } from '@/features/recipes/pages/RecipeFormPage'
import { AppHeader } from '@/shared/components/AppHeader'
import { buildValidTestToken } from '@/test/jwt'
import { renderWithProviders } from '@/test/render'

// jsdom cannot decode images, so compression is replaced by a pass-through.
vi.mock('@/shared/lib/compressImage', () => ({
  compressImage: (file: File) => Promise.resolve(file),
}))

const TOKEN_KEY = 'lets-eat-auth-token'
const NOTICE = 'Your draft was restored, please submit again.'

function renderForm() {
  return renderWithProviders(
    <>
      <AppHeader />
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
      </Routes>
    </>,
    { route: '/recipes/new' },
  )
}

describe('logging out with a form open', () => {
  it('leaves no draft for the next login', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    const user = userEvent.setup()

    const first = renderForm()
    await user.type(screen.getByLabelText('Name'), 'Secret soup')
    await user.click(screen.getByRole('button', { name: 'Logout' }))
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    first.unmount()

    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    renderForm()

    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument()
  })
})
