import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { SessionExpiredError } from '@/shared/auth/sessionExpired'
import { clearAllDrafts, useFormDraft } from '@/shared/forms/useFormDraft'
import { buildValidTestToken } from '@/test/jwt'

const schema = z.object({ name: z.string() })
const TOKEN_KEY = 'lets-eat-auth-token'

function renderDraftHook(route: string) {
  const wrapper = ({ children }: PropsWithChildren) => (
    <MemoryRouter
      initialEntries={[route]}
      future={{ v7_relativeSplatPath: true, v7_startTransition: true }}
    >
      {children}
    </MemoryRouter>
  )
  return renderHook(() => useFormDraft(schema), { wrapper })
}

describe('useFormDraft', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('still clears the token when the browser blocks storage for the draft', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    const { result } = renderDraftHook('/recipes/new')

    await act(() =>
      result.current.submitGuarded({ name: 'Soup' }, false, () =>
        Promise.reject(new SessionExpiredError()),
      ),
    )

    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull()
    expect(result.current.submitError).toBeNull()
  })

  it('saves the values when the session expired, clears the token and restores them next time', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    const first = renderDraftHook('/recipes/new')

    await act(() =>
      first.result.current.submitGuarded({ name: 'Soup' }, false, () =>
        Promise.reject(new SessionExpiredError()),
      ),
    )

    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull()
    first.unmount()

    const second = renderDraftHook('/recipes/new')
    expect(second.result.current.draft).toEqual({ name: 'Soup' })
    expect(second.result.current.notice).toBe(
      'Your draft was restored, please submit again.',
    )
  })

  it('asks to choose the photo again when one was selected', async () => {
    const first = renderDraftHook('/places/new')
    await act(() =>
      first.result.current.submitGuarded({ name: 'Cafe' }, true, () =>
        Promise.reject(new SessionExpiredError()),
      ),
    )
    first.unmount()

    const second = renderDraftHook('/places/new')
    expect(second.result.current.notice).toBe(
      'Your draft was restored, please submit again. Choose the photo again.',
    )
  })

  it('ignores a draft saved for a different route and a corrupt draft', () => {
    window.sessionStorage.setItem(
      'lets-eat-draft:/recipes/new',
      JSON.stringify({ values: { name: 'Soup' }, hadPhoto: false }),
    )
    window.sessionStorage.setItem('lets-eat-draft:/places/new', '{not json')

    expect(renderDraftHook('/recipes/other').result.current.draft).toBeNull()
    expect(renderDraftHook('/places/new').result.current.draft).toBeNull()
  })

  it('clearDraft removes the draft', () => {
    window.sessionStorage.setItem(
      'lets-eat-draft:/recipes/new',
      JSON.stringify({ values: { name: 'Soup' }, hadPhoto: false }),
    )
    const { result } = renderDraftHook('/recipes/new')

    act(() => result.current.clearDraft())

    expect(window.sessionStorage.getItem('lets-eat-draft:/recipes/new')).toBe(
      null,
    )
  })

  it('shows an error and keeps the token for any other failure', async () => {
    window.localStorage.setItem(TOKEN_KEY, buildValidTestToken())
    const { result } = renderDraftHook('/recipes/new')

    await act(() =>
      result.current.submitGuarded({ name: 'Soup' }, false, () =>
        Promise.reject(new Error('Request failed with status 403')),
      ),
    )

    expect(result.current.submitError).toBe('Could not save. Please try again.')
    expect(window.localStorage.getItem(TOKEN_KEY)).not.toBeNull()
    expect(window.sessionStorage.length).toBe(0)
  })
})

describe('clearAllDrafts', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('removes every draft and leaves other keys alone', () => {
    window.sessionStorage.setItem('lets-eat-draft:/recipes/new', '{}')
    window.sessionStorage.setItem('lets-eat-draft:/places/3/edit', '{}')
    window.sessionStorage.setItem('other-key', 'keep')

    clearAllDrafts()

    expect(window.sessionStorage.length).toBe(1)
    expect(window.sessionStorage.getItem('other-key')).toBe('keep')
  })

  it('does not throw when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'key').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    window.sessionStorage.setItem('lets-eat-draft:/recipes/new', '{}')

    expect(() => clearAllDrafts()).not.toThrow()
  })
})
