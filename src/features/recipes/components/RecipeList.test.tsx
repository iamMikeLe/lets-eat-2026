import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { RecipeList } from '@/features/recipes/components/RecipeList'
import type { Recipe } from '@/features/recipes/types'

const recipe: Recipe = {
  id: 'r1',
  name: 'Pho',
  tags: ['soup'],
  rating: 4,
  isFavorite: false,
  ingredients: [],
  instructions: [],
}

function renderList(canManage: boolean, onToggleFavorite = vi.fn()) {
  render(
    <MemoryRouter
      future={{ v7_relativeSplatPath: true, v7_startTransition: true }}
    >
      <RecipeList
        recipes={[recipe]}
        canManage={canManage}
        onToggleFavorite={onToggleFavorite}
      />
    </MemoryRouter>,
  )
  return onToggleFavorite
}

describe('RecipeList', () => {
  it('links the recipe name to its page and keeps the controls out of that link', async () => {
    const onToggleFavorite = renderList(true)

    const link = screen.getByRole('link', { name: 'Pho' })
    expect(link).toHaveAttribute('href', '/recipes/r1')
    expect(link.querySelector('a, button')).toBeNull()

    const favorite = screen.getByRole('button', { name: 'Favourite Pho' })
    expect(favorite.closest('a')).toBeNull()
    expect(screen.getByRole('link', { name: 'Edit Pho' })).toHaveAttribute(
      'href',
      '/recipes/r1/edit',
    )

    await userEvent.click(favorite)
    expect(onToggleFavorite).toHaveBeenCalledWith(recipe)
  })

  it('hides the controls when the user cannot manage recipes', () => {
    renderList(false)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Edit Pho' }),
    ).not.toBeInTheDocument()
  })
})
