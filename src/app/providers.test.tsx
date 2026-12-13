import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { AppProviders } from '@/app/providers'
import { useAuth } from '@/features/auth/useAuth'
import { useDeleteRecipe } from '@/features/recipes/hooks'
import { buildValidTestToken } from '@/test/jwt'
import { server } from '@/test/server'

const TOKEN_KEY = 'lets-eat-auth-token'
const MEALS_URL = 'https://api.mike-le.info/api/meals'

function DeleteProbe() {
  const { isAuthenticated } = useAuth()
  const deleteRecipe = useDeleteRecipe()

  return (
    <>
      <p>{isAuthenticated ? 'Logged in' : 'Logged out'}</p>
      <button type="button" onClick={() => deleteRecipe.mutate('r1')}>
        Delete
      </button>
    </>
  )
}

describe('AppProviders', () => {
  it('logs the user out when a delete is rejected with a 401', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    server.use(
      http.delete(
        `${MEALS_URL}/r1`,
        () => new HttpResponse(null, { status: 401 }),
      ),
    )
    const user = userEvent.setup()

    render(
      <AppProviders>
        <DeleteProbe />
      </AppProviders>,
    )
    expect(screen.getByText('Logged in')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(await screen.findByText('Logged out')).toBeInTheDocument()
    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('keeps the user logged in when a delete gets a real 403', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    let wasRequested = false
    server.use(
      http.delete(`${MEALS_URL}/r1`, () => {
        wasRequested = true
        return new HttpResponse(null, { status: 403 })
      }),
    )
    const user = userEvent.setup()

    render(
      <AppProviders>
        <DeleteProbe />
      </AppProviders>,
    )

    await user.click(screen.getByRole('button', { name: 'Delete' }))

    await screen.findByText('Logged in')
    expect(wasRequested).toBe(true)
    expect(window.localStorage.getItem(TOKEN_KEY)).not.toBeNull()
  })
})
