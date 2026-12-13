import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { PlaceList } from '@/features/places/components/PlaceList'
import type { Place } from '@/features/places/types'

const place: Place = {
  id: 'p1',
  name: 'Noodle Bar',
  city: 'Hanoi',
  tags: ['soup'],
  rating: 4.5,
  isFavorite: false,
  placeMeals: [],
}

function renderList(canManage: boolean, onToggleFavorite = vi.fn()) {
  render(
    <MemoryRouter
      future={{ v7_relativeSplatPath: true, v7_startTransition: true }}
    >
      <PlaceList
        places={[place]}
        canManage={canManage}
        onToggleFavorite={onToggleFavorite}
      />
    </MemoryRouter>,
  )
  return onToggleFavorite
}

describe('PlaceList', () => {
  it('links the place name to its page and keeps the controls out of that link', async () => {
    const onToggleFavorite = renderList(true)

    const link = screen.getByRole('link', { name: 'Noodle Bar' })
    expect(link).toHaveAttribute('href', '/places/p1')
    expect(link.querySelector('a, button')).toBeNull()

    const favorite = screen.getByRole('button', { name: 'Add to favorites' })
    expect(favorite.closest('a')).toBeNull()
    const edit = screen.getByRole('link', { name: 'Edit place' })
    expect(edit).toHaveAttribute('href', '/places/p1/edit')
    expect(edit.parentElement?.closest('a')).toBeNull()

    await userEvent.click(favorite)
    expect(onToggleFavorite).toHaveBeenCalledWith(place)
  })

  it('hides the controls when the user cannot manage places', () => {
    renderList(false)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Edit place' }),
    ).not.toBeInTheDocument()
  })

  it('shows no rating for a place stored with rating 0', () => {
    render(
      <MemoryRouter
        future={{ v7_relativeSplatPath: true, v7_startTransition: true }}
      >
        <PlaceList
          places={[{ ...place, rating: 0 }]}
          canManage={false}
          onToggleFavorite={vi.fn()}
        />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Noodle Bar' })).toBeVisible()
    expect(screen.queryByText(/★/)).not.toBeInTheDocument()
    expect(screen.queryByText(/0\.0/)).not.toBeInTheDocument()
  })
})
