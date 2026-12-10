import { afterEach, describe, expect, it, vi } from 'vitest'

import { applyStartingTheme, getPreferredTheme } from '@/shared/theme/theme'

function mockSystemPrefersDark(prefersDark: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockReturnValue({ matches: prefersDark }),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.classList.remove('dark')
})

describe('starting theme', () => {
  it('is dark when dark is saved, even if the system prefers light', () => {
    mockSystemPrefersDark(false)
    window.localStorage.setItem('lets-eat-theme', 'dark')

    applyStartingTheme()

    expect(document.documentElement).toHaveClass('dark')
  })

  it('follows the system when nothing is saved', () => {
    mockSystemPrefersDark(true)

    expect(getPreferredTheme()).toBe('dark')

    mockSystemPrefersDark(false)

    expect(getPreferredTheme()).toBe('light')
  })

  it('falls back to the system for an unknown saved value', () => {
    mockSystemPrefersDark(true)
    window.localStorage.setItem('lets-eat-theme', 'sepia')

    applyStartingTheme()

    expect(document.documentElement).toHaveClass('dark')
  })

  it('does not save a theme the user has not chosen', () => {
    mockSystemPrefersDark(true)

    applyStartingTheme()

    expect(window.localStorage.getItem('lets-eat-theme')).toBeNull()
  })
})
