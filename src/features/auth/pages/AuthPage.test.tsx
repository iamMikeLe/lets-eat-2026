import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AuthPage } from './AuthPage'
import { buildValidTestToken } from '@/test/jwt'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const LOGIN_URL = 'https://api.mike-le.info/api/auth/local'

function LocationProbe() {
  const location = useLocation()
  return <p>Now at {`${location.pathname}${location.search}`}</p>
}

function renderLogin(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route path="*" element={<LocationProbe />} />
    </Routes>,
    { route },
  )
}

describe('AuthPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends the user back to the page named in ?redirect= after login', async () => {
    server.use(
      http.post(LOGIN_URL, () =>
        HttpResponse.json({ jwt: buildValidTestToken() }),
      ),
    )
    const user = userEvent.setup()
    renderLogin(`/auth?redirect=${encodeURIComponent('/places/new?copy=1')}`)

    await user.type(screen.getByLabelText('Email or username'), 'mike')
    await user.type(screen.getByLabelText('Password'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(
      await screen.findByText('Now at /places/new?copy=1'),
    ).toBeInTheDocument()
  })

  it.each([
    '//example.com',
    'https://example.com',
    '',
    '/\t/example.com',
    '/\n/example.com',
    '/..//example.com',
    '//',
  ])(
    'sends the user to the recipe list for the redirect %j',
    async (redirect) => {
      server.use(
        http.post(LOGIN_URL, () =>
          HttpResponse.json({ jwt: buildValidTestToken() }),
        ),
      )
      const user = userEvent.setup()
      renderLogin(`/auth?redirect=${encodeURIComponent(redirect)}`)

      await user.type(screen.getByLabelText('Email or username'), 'mike')
      await user.type(screen.getByLabelText('Password'), 'secret')
      await user.click(screen.getByRole('button', { name: 'Login' }))

      expect(await screen.findByText('Now at /recipes')).toBeInTheDocument()
    },
  )

  it('still follows a valid redirect in browsers without URL.canParse', async () => {
    server.use(
      http.post(LOGIN_URL, () =>
        HttpResponse.json({ jwt: buildValidTestToken() }),
      ),
    )
    const originalCanParse = URL.canParse
    Reflect.deleteProperty(URL, 'canParse')
    try {
      const user = userEvent.setup()
      renderLogin(`/auth?redirect=${encodeURIComponent('/places/new?copy=1')}`)

      await user.type(screen.getByLabelText('Email or username'), 'mike')
      await user.type(screen.getByLabelText('Password'), 'secret')
      await user.click(screen.getByRole('button', { name: 'Login' }))

      expect(
        await screen.findByText('Now at /places/new?copy=1'),
      ).toBeInTheDocument()
    } finally {
      URL.canParse = originalCanParse
    }
  })

  it('shows an error for a wrong password and keeps the email', async () => {
    server.use(
      http.post(LOGIN_URL, () =>
        HttpResponse.json({ error: 'invalid' }, { status: 400 }),
      ),
    )
    const user = userEvent.setup()
    renderLogin('/auth')

    await user.type(screen.getByLabelText('Email or username'), 'mike')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Authentication failed',
    )
    expect(screen.getByLabelText('Email or username')).toHaveValue('mike')
  })

  it('says the login cannot be kept when the browser blocks storage', async () => {
    server.use(
      http.post(LOGIN_URL, () =>
        HttpResponse.json({ jwt: buildValidTestToken() }),
      ),
    )
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    const user = userEvent.setup()
    renderLogin('/auth')

    await user.type(screen.getByLabelText('Email or username'), 'mike')
    await user.type(screen.getByLabelText('Password'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /browser is blocking storage/i,
    )
  })
})
