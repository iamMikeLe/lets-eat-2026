import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PlaceFormPage } from './PlaceFormPage'
import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { clearAuthToken } from '@/shared/auth/token'
import { buildValidTestToken } from '@/test/jwt'
import { applyCrop } from '@/test/applyCrop'
import { renderWithProviders } from '@/test/render'

// jsdom has no canvas, so cropping is replaced by a pass-through.
vi.mock('@/shared/lib/compressImage', () => import('@/test/cropImageMock'))

const TOKEN_KEY = 'lets-eat-auth-token'
const NOTICE = 'Your draft was restored, please submit again.'

function renderProtectedForm() {
  return renderWithProviders(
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
}

describe('PlaceFormPage draft', () => {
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

    const first = renderProtectedForm()
    await user.type(screen.getByLabelText('Name'), 'Corner Cafe')
    await user.upload(
      screen.getByLabelText('Cover photo'),
      new File(['pixels'], 'cafe.png', { type: 'image/png' }),
    )
    await applyCrop(user)
    await user.click(
      await screen.findByRole('button', { name: 'Remove image' }),
    )

    act(() => clearAuthToken())
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    first.unmount()

    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    renderProtectedForm()

    expect(screen.getByText(NOTICE)).toBeInTheDocument()
  })
})
