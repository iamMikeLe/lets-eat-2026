import { jsPDF } from 'jspdf'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Recipe } from '@/features/recipes/types'

import { buildMenuPdf, menuFileName } from './pdf'

// Fonts and canvas photos need a browser; the layout code is what is tested.
vi.mock('./pdfFonts', () => ({ registerMenuFonts: vi.fn() }))
const cropPhoto = vi.fn<(url: string) => Promise<string | null>>()
vi.mock('./photoCrop', () => ({
  cropPhoto: (url: string) => cropPhoto(url),
}))

function dish(overrides: Partial<Recipe>): Recipe {
  return {
    id: 'd1',
    name: 'Soup',
    tags: [],
    rating: 0,
    isFavorite: false,
    ingredients: [],
    instructions: [],
    ...overrides,
  }
}

function drawnLines(text: { mock: { calls: unknown[][] } }): string[] {
  return text.mock.calls.flatMap(([content]) =>
    Array.isArray(content) ? content.map(String) : [String(content)],
  )
}

beforeEach(() => {
  cropPhoto.mockResolvedValue('data:image/jpeg;base64,AAAA')
  vi.spyOn(jsPDF.prototype, 'addImage').mockReturnValue(new jsPDF())
})

describe('menuFileName', () => {
  it('uses the title and the date', () => {
    expect(menuFileName('Svíčková na smetaně', new Date(2026, 11, 5))).toBe(
      'menu-svickova-na-smetane-2026-12-05.pdf',
    )
  })

  it('leaves the title out when it is empty', () => {
    expect(menuFileName('  ', new Date(2026, 0, 31))).toBe(
      'menu-2026-01-31.pdf',
    )
  })
})

describe('buildMenuPdf', () => {
  it('draws one A4 page with the title and dish names, Czech included', async () => {
    const text = vi.spyOn(jsPDF.prototype, 'text')

    const { pdf, missingPhotos } = await buildMenuPdf({
      layout: 'pictures',
      title: 'Nedělní oběd',
      subtitle: '',
      slots: [dish({ name: 'Svíčková na smetaně' }), null, null, null, null, null],
    })

    expect(pdf.getNumberOfPages()).toBe(1)
    expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(210)
    expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(297)
    expect(drawnLines(text)).toContain('Svíčková na smetaně')
    expect(drawnLines(text)).toContain('Nedělní oběd')
    expect(missingPhotos).toEqual(['Svíčková na smetaně'])
  })

  it('cuts a long description with an ellipsis', async () => {
    const text = vi.spyOn(jsPDF.prototype, 'text')
    const words = Array.from({ length: 200 }, () => 'slovo').join(' ')

    await buildMenuPdf({
      layout: 'descriptions',
      title: 'Menu',
      subtitle: '',
      slots: [dish({ description: words }), null, null],
    })

    const lines = drawnLines(text).filter((line) => line.startsWith('slovo'))
    expect(lines).toHaveLength(6)
    expect(lines[5]?.endsWith('…')).toBe(true)
  })

  it('uses the placeholder and names the dish when a photo fails', async () => {
    cropPhoto.mockResolvedValueOnce(null)

    const { missingPhotos } = await buildMenuPdf({
      layout: 'descriptions',
      title: 'Menu',
      subtitle: '',
      slots: [
        dish({ id: 'a', name: 'Soup', imageUrl: 'https://photos.test/a.jpg' }),
        dish({ id: 'b', name: 'Stew', imageUrl: 'https://photos.test/b.jpg' }),
        null,
      ],
    })

    expect(missingPhotos).toEqual(['Soup'])
  })
})
