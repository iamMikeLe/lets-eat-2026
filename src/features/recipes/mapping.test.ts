import { describe, expect, it } from 'vitest'

import { normalizeRecipe, resolveImageUrl } from './mapping'

describe('normalizeRecipe', () => {
  it('turns a Strapi recipe into the app type', () => {
    const recipe = normalizeRecipe({
      documentId: 'abc',
      id: 7,
      name: 'Pho',
      description: 'Noodle soup',
      tags: ['soup', 3],
      rating: '4',
      isFavorite: true,
      imageUrl: '/uploads/pho.jpg',
      prepTime: 10,
      cookTime: '30',
      servings: 2,
      ingredients: ['noodles'],
      instructions: ['boil'],
    })

    expect(recipe).toEqual({
      id: 'abc',
      name: 'Pho',
      description: 'Noodle soup',
      tags: ['soup'],
      rating: 4,
      isFavorite: true,
      imageUrl: 'https://api.mike-le.info/uploads/pho.jpg',
      prepTime: 10,
      cookTime: 30,
      servings: 2,
      ingredients: ['noodles'],
      instructions: ['boil'],
    })
  })

  it('fills defaults when optional fields are missing', () => {
    expect(normalizeRecipe({ id: 3, attributes: { name: 'Toast' } })).toEqual({
      id: '3',
      name: 'Toast',
      description: undefined,
      tags: [],
      rating: 0,
      isFavorite: false,
      imageUrl: undefined,
      prepTime: undefined,
      cookTime: undefined,
      servings: undefined,
      ingredients: [],
      instructions: [],
    })
  })
})

describe('resolveImageUrl', () => {
  it('adds the API host to a path without a host', () => {
    expect(resolveImageUrl('/uploads/a.jpg')).toBe(
      'https://api.mike-le.info/uploads/a.jpg',
    )
  })

  it('keeps a full URL and drops empty values', () => {
    expect(resolveImageUrl('https://cdn.example.com/a.jpg')).toBe(
      'https://cdn.example.com/a.jpg',
    )
    expect(resolveImageUrl('  ')).toBeUndefined()
    expect(resolveImageUrl(undefined)).toBeUndefined()
  })
})
