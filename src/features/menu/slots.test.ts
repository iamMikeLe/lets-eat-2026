import { describe, expect, it } from 'vitest'

import type { Recipe } from '@/features/recipes/types'

import { applyDrop, placeDish, removeDish, resizeSlots } from './slots'

function dish(id: string): Recipe {
  return {
    id,
    name: `Dish ${id}`,
    tags: [],
    rating: 0,
    isFavorite: false,
    ingredients: [],
    instructions: [],
  }
}

const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(dish)

describe('menu slots', () => {
  it('places a library dish into an empty slot', () => {
    expect(placeDish([null, null], 1, a)).toEqual([null, a])
  })

  it('replaces the dish in a filled slot', () => {
    expect(placeDish([a, null], 0, b)).toEqual([b, null])
  })

  it('ignores a library dish that is already placed', () => {
    const slots = [a, null]
    expect(placeDish(slots, 1, a)).toBe(slots)
  })

  it('swaps two slots when dragging between them', () => {
    expect(placeDish([a, b, null], 1, a, 0)).toEqual([b, a, null])
    expect(placeDish([a, null, null], 2, a, 0)).toEqual([null, null, a])
  })

  it('removes a dish', () => {
    expect(removeDish([a, b], 0)).toEqual([null, b])
  })

  it('keeps the first slots and reports the dishes taken off the page', () => {
    const result = resizeSlots([a, null, b, c, null, d], 3)
    expect(result.slots).toEqual([a, null, b])
    expect(result.removed).toEqual([c, d])
  })

  it('grows with empty slots and removes nothing', () => {
    const result = resizeSlots([a, b, c], 6)
    expect(result.slots).toEqual([a, b, c, null, null, null])
    expect(result.removed).toEqual([])
  })

  describe('applyDrop', () => {
    it('places a library dish on the target slot', () => {
      const dragged = { type: 'library', dish: a }
      expect(applyDrop([null, null], dragged, { index: 1 })).toEqual([null, a])
    })

    it('swaps when a slot is dropped on another slot', () => {
      const dragged = { type: 'slot', index: 0, dish: a }
      expect(applyDrop([a, b], dragged, { index: 1 })).toEqual([b, a])
    })

    it('changes nothing when dropped on its own slot or outside', () => {
      const slots = [a, b]
      const dragged = { type: 'slot', index: 0, dish: a }
      expect(applyDrop(slots, dragged, { index: 0 })).toBe(slots)
      expect(applyDrop(slots, dragged, undefined)).toBe(slots)
    })
  })
})
