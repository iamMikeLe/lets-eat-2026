import { screen } from '@testing-library/react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { RequireAuth } from '@/features/auth/components/RequireAuth'
import { buildExpiredTestToken, buildValidTestToken } from '@/test/jwt'
import { renderWithProviders } from '@/test/render'

const TOKEN_KEY = 'lets-eat-auth-token'

function LoginProbe() {
  const location = useLocation()
  return <p>Login at {location.search}</p>
}

function renderProtectedRoute(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/auth" element={<LoginProbe />} />
      <Route
        path="/recipes/new"
        element={
          <RequireAuth>
            <p>Protected form</p>
          </RequireAuth>
        }
      />
    </Routes>,
    { route },
  )
}

describe('RequireAuth', () => {
  it('sends an expired session to login and keeps the path and query string', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildExpiredTestToken())

    renderProtectedRoute('/recipes/new?copy=1')

    expect(
      await screen.findByText(
        `Login at ?redirect=${encodeURIComponent('/recipes/new?copy=1')}`,
      ),
    ).toBeInTheDocument()
    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('treats garbage in the token key as logged out without crashing', async () => {
    window.localStorage.setItem(TOKEN_KEY, 'garbage')

    renderProtectedRoute('/recipes/new')

    expect(await screen.findByText(/^Login at/)).toBeInTheDocument()
  })

  it('shows the page for a valid session', () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())

    renderProtectedRoute('/recipes/new')

    expect(screen.getByText('Protected form')).toBeInTheDocument()
  })
})
