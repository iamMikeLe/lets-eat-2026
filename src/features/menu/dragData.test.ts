import { describe, expect, it } from 'vitest'

import type { Recipe } from '@/features/recipes/types'

import {
  dragAnnouncements,
  dropIndex,
  isLibraryDrag,
  isSlotDrag,
} from './dragData'

const soup: Recipe = {
  id: 's',
  name: 'Soup',
  tags: [],
  rating: 0,
  isFavorite: false,
  ingredients: [],
  instructions: [],
}

describe('drag data', () => {
  it('recognises library and slot drags', () => {
    expect(isLibraryDrag({ type: 'library', dish: soup })).toBe(true)
    expect(isSlotDrag({ type: 'slot', index: 2, dish: soup })).toBe(true)
  })

  it('rejects malformed data', () => {
    expect(isLibraryDrag(undefined)).toBe(false)
    expect(isLibraryDrag({ type: 'library', dish: { id: 1 } })).toBe(false)
    expect(isSlotDrag({ type: 'slot', dish: soup })).toBe(false)
  })

  it('reads the slot index of a drop target', () => {
    expect(dropIndex({ index: 3 })).toBe(3)
    expect(dropIndex({})).toBeUndefined()
    expect(dropIndex(undefined)).toBeUndefined()
  })

  it('announces in dish names and slot numbers', () => {
    const active = { data: { current: { type: 'library', dish: soup } } }
    const over = { data: { current: { index: 1 } } }

    expect(dragAnnouncements.onDragStart({ active })).toBe('Picked up Soup.')
    expect(dragAnnouncements.onDragOver({ active, over })).toBe(
      'Soup is over slot 2.',
    )
    expect(dragAnnouncements.onDragEnd({ active, over: null })).toBe(
      'Soup was dropped outside the page.',
    )
  })
})
