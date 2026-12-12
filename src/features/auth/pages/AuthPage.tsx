import type { FormEvent } from 'react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { useAuth } from '@/features/auth/useAuth'
import { AuthStorageUnavailableError } from '@/shared/auth/token'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

function safeRedirectPath(value: string | null) {
  if (value === null || !value.startsWith('/')) return '/recipes'
  // The URL parser drops tabs and newlines and reads `\` as `/`, so resolve
  // the value the way the browser will and keep it only if it stays on this origin.
  if (!URL.canParse(value, window.location.origin)) return '/recipes'
  const url = new URL(value, window.location.origin)
  // Dot segments can leave a path starting with `//`, which loads as another site.
  if (url.origin !== window.location.origin || url.pathname.startsWith('//')) {
    return '/recipes'
  }
  return url.pathname + url.search + url.hash
}

export function AuthPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectPath = safeRedirectPath(searchParams.get('redirect'))

  const { isAuthenticated, login, logout } = useAuth()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    setIsLoading(true)

    try {
      await login(identifier, password)
      navigate(redirectPath)
    } catch (error) {
      setErrorMessage(
        error instanceof AuthStorageUnavailableError
          ? 'Your browser is blocking storage, so the login cannot be kept. Allow site storage and try again.'
          : 'Authentication failed. Please check credentials.',
      )
      setIsLoading(false)
      return
    }

    setIsLoading(false)
  }

  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col justify-center gap-6 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Login</h1>
        <p className="text-sm text-muted-foreground">
          Login to unlock creating, editing, deleting, and image uploads.
        </p>
      </header>

      <section className="rounded-lg border bg-card p-4 text-card-foreground">
        {isAuthenticated ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              You are authenticated.
            </p>
            <div className="flex gap-2">
              <Button type="button" onClick={() => navigate('/recipes')}>
                Back to recipes
              </Button>
              <Button type="button" variant="outline" onClick={logout}>
                Logout
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-sm font-medium">
              Email or username
              <Input
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoComplete="username"
              />
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Password
              <Input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />
            </label>

            {errorMessage ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {errorMessage}
              </p>
            ) : null}

            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        )}
      </section>
    </main>
  )
}
