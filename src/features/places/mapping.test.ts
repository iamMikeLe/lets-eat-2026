import { describe, expect, it } from 'vitest'

import { normalizePlace, resolveImageUrl } from './mapping'

describe('normalizePlace', () => {
  it('turns a Strapi place into the app type', () => {
    const place = normalizePlace({
      id: 1,
      documentId: 'abc',
      name: 'Trattoria',
      city: 'Rome',
      tags: ['pizza', 3],
      rating: '4.5',
      isFavorite: true,
      coverImageUrl: '/uploads/cover.jpg',
      placeMeals: {
        data: [{ id: 2, description: 'Margherita', rating: 5 }],
      },
    })

    expect(place).toMatchObject({
      id: 'abc',
      name: 'Trattoria',
      city: 'Rome',
      tags: ['pizza'],
      rating: 4.5,
      isFavorite: true,
      coverImageUrl: 'https://api.mike-le.info/uploads/cover.jpg',
      placeMeals: [{ id: '2', description: 'Margherita', rating: 5 }],
    })
  })

  it('fills defaults when optional fields are missing', () => {
    expect(normalizePlace({ id: 7 })).toEqual({
      id: '7',
      name: '',
      address: undefined,
      city: undefined,
      country: undefined,
      tags: [],
      rating: 0,
      description: undefined,
      isFavorite: false,
      visitedAt: undefined,
      priceLevel: undefined,
      coverImageUrl: undefined,
      placeMeals: [],
    })
  })
})

describe('resolveImageUrl', () => {
  it('adds the API host to a path without a host', () => {
    expect(resolveImageUrl('/uploads/a.jpg')).toBe(
      'https://api.mike-le.info/uploads/a.jpg',
    )
  })

  it('keeps absolute urls and ignores empty values', () => {
    expect(resolveImageUrl('https://cdn.example/a.jpg')).toBe(
      'https://cdn.example/a.jpg',
    )
    expect(resolveImageUrl('  ')).toBeUndefined()
    expect(resolveImageUrl(undefined)).toBeUndefined()
  })
})
