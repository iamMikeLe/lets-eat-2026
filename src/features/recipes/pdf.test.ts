import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Recipe } from './types'
import { exportRecipesToPdf } from './pdf'

const drawn = vi.hoisted(() => ({
  fonts: [] as string[],
  lines: [] as string[],
  saved: 0,
}))

vi.mock('jspdf', async (importOriginal) => {
  const original = await importOriginal<typeof import('jspdf')>()
  class RecordingPdf extends original.jsPDF {
    constructor(...args: ConstructorParameters<typeof original.jsPDF>) {
      super(...args)
      const text = this.text.bind(this)
      this.text = (content, ...rest) => {
        drawn.lines.push(...[content].flat().map(String))
        return text(content, ...rest)
      }
      const setFont = this.setFont.bind(this)
      this.setFont = (family, ...rest) => {
        drawn.fonts.push(family)
        return setFont(family, ...rest)
      }
      Object.assign(this, {
        save: () => {
          drawn.saved += 1
        },
      })
    }
  }
  return { ...original, jsPDF: RecordingPdf }
})

// Font files need a browser fetch; the export is what is tested.
const registerPdfFonts = vi.fn<() => Promise<void>>()
vi.mock('@/shared/lib/pdfFonts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/lib/pdfFonts')>()),
  registerPdfFonts: () => registerPdfFonts(),
}))

const recipe: Recipe = {
  id: 'r1',
  name: 'Svíčková na smetaně',
  tags: [],
  rating: 5,
  isFavorite: false,
  ingredients: [],
  instructions: [],
}

describe('exportRecipesToPdf', () => {
  beforeEach(() => {
    drawn.fonts = []
    drawn.lines = []
    drawn.saved = 0
    registerPdfFonts.mockReset()
    registerPdfFonts.mockResolvedValue(undefined)
  })

  it('loads the embedded fonts and draws Czech names with them', async () => {
    await exportRecipesToPdf([recipe])

    expect(registerPdfFonts).toHaveBeenCalledTimes(1)
    expect(drawn.lines).toContain('Svíčková na smetaně')
    expect(drawn.fonts).toContain('Fraunces')
    expect(drawn.fonts).toContain('Nunito')
    expect(drawn.fonts).not.toContain('helvetica')
    expect(drawn.saved).toBe(1)
  })

  it('does not save a file when the fonts fail to load', async () => {
    registerPdfFonts.mockRejectedValue(new Error('Could not load the font'))

    await expect(exportRecipesToPdf([recipe])).rejects.toThrow(
      'Could not load the font',
    )
    expect(drawn.saved).toBe(0)
  })
})
