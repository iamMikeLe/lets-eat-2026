import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Recipe } from '@/features/recipes/types'

import { buildMenuPdf, menuFileName } from './pdf'

// Records the text each page draws, on top of the real jsPDF.
const drawn = vi.hoisted(() => ({ lines: [] as string[] }))
vi.mock('jspdf', async (importOriginal) => {
  const original = await importOriginal<typeof import('jspdf')>()
  class RecordingPdf extends original.jsPDF {
    constructor(...args: ConstructorParameters<typeof original.jsPDF>) {
      super(...args)
      // The real fonts are not loaded here; skip the "unknown font" warnings.
      this.setFont = () => this
      const text = this.text.bind(this)
      this.text = (content, ...rest) => {
        drawn.lines.push(...[content].flat().map(String))
        return text(content, ...rest)
      }
    }
  }
  return { ...original, jsPDF: RecordingPdf }
})

// Fonts and canvas photos need a browser; the layout code is what is tested.
vi.mock('@/shared/lib/pdfFonts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/lib/pdfFonts')>()),
  registerPdfFonts: vi.fn(),
}))
const cropPhoto = vi.fn<(url: string) => Promise<string | null>>()
vi.mock('./photoCrop', () => ({
  cropPhoto: (url: string) => cropPhoto(url),
}))

// A 1 x 1 pixel JPEG, so the real addImage has something to embed.
const TINY_JPEG =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='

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

beforeEach(() => {
  drawn.lines = []
  cropPhoto.mockResolvedValue(TINY_JPEG)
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
    const { pdf, missingPhotos } = await buildMenuPdf({
      layout: 'pictures',
      title: 'Nedělní oběd',
      subtitle: '',
      slots: [
        dish({ name: 'Svíčková na smetaně' }),
        null,
        null,
        null,
        null,
        null,
      ],
    })

    expect(pdf.getNumberOfPages()).toBe(1)
    expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(210)
    expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(297)
    expect(drawn.lines).toContain('Svíčková na smetaně')
    expect(drawn.lines).toContain('Nedělní oběd')
    expect(missingPhotos).toEqual(['Svíčková na smetaně'])
  })

  it('cuts a long description with an ellipsis', async () => {
    const words = Array.from({ length: 200 }, () => 'slovo').join(' ')

    await buildMenuPdf({
      layout: 'descriptions',
      title: 'Menu',
      subtitle: '',
      slots: [dish({ description: words }), null, null],
    })

    const lines = drawn.lines.filter((line) => line.startsWith('slovo'))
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
