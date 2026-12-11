import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { jsPDF } from 'jspdf'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { server } from '@/test/server'

import { registerMenuFonts } from './pdfFonts'

const FONT_URLS = 'http://localhost/src/assets/fonts/:file'

describe('registerMenuFonts', () => {
  it('registers the heading and text fonts on the document', async () => {
    server.use(
      http.get(FONT_URLS, async ({ params }) => {
        const file = path.join(
          process.cwd(),
          'src/assets/fonts',
          String(params.file),
        )
        return HttpResponse.arrayBuffer((await readFile(file)).buffer)
      }),
    )
    const pdf = new jsPDF()

    await registerMenuFonts(pdf)

    const fonts = pdf.getFontList()
    expect(fonts.Fraunces).toEqual(expect.arrayContaining(['normal', 'bold']))
    expect(fonts.Nunito).toContain('normal')
  })

  it('rejects when a font file cannot be loaded', async () => {
    server.use(
      http.get(FONT_URLS, () => new HttpResponse(null, { status: 404 })),
    )

    await expect(registerMenuFonts(new jsPDF())).rejects.toThrow(
      /Could not load the font/,
    )
  })
})
