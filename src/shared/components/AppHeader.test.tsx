import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AppHeader } from '@/shared/components/AppHeader'
import { renderWithProviders } from '@/test/render'

afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.classList.remove('dark')
})

describe('AppHeader theme', () => {
  it('saves nothing when it only renders', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }))
    window.localStorage.setItem('lets-eat-theme', 'sepia')

    renderWithProviders(<AppHeader />)

    expect(window.localStorage.getItem('lets-eat-theme')).toBe('sepia')
  })

  it('saves and applies the new theme when the toggle is used', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
    renderWithProviders(<AppHeader />)

    await userEvent.click(
      screen.getByRole('button', { name: 'Switch to dark theme' }),
    )

    expect(window.localStorage.getItem('lets-eat-theme')).toBe('dark')
    expect(document.documentElement).toHaveClass('dark')
  })
})
