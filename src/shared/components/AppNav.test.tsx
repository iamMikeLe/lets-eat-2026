import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { AppNavBottom } from '@/shared/components/AppNav'
import { renderWithProviders } from '@/test/render'

describe('AppNavBottom', () => {
  it('marks only the current route tab with aria-current', () => {
    renderWithProviders(<AppNavBottom />, { route: '/recipes' })

    const links = within(screen.getByRole('navigation')).getAllByRole('link')
    const current = links.filter(
      (link) => link.getAttribute('aria-current') === 'page',
    )

    expect(current).toHaveLength(1)
    expect(current[0]).toHaveTextContent('Recipes')
  })

  it('marks no tab as current on an unrelated route', () => {
    renderWithProviders(<AppNavBottom />, { route: '/nowhere' })

    const links = within(screen.getByRole('navigation')).getAllByRole('link')

    expect(links.some((link) => link.hasAttribute('aria-current'))).toBe(false)
  })
})
