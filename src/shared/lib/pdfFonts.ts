import type { jsPDF } from 'jspdf'

import fraunces from '@/assets/fonts/Fraunces-Regular.ttf?url'
import frauncesSemiBold from '@/assets/fonts/Fraunces-SemiBold.ttf?url'
import nunito from '@/assets/fonts/Nunito-Regular.ttf?url'

// Fraunces for headings and Nunito for text. Both are SIL Open Font License
// 1.1, cut down to Latin and Latin Extended-A so Czech letters print. They are
// fetched only when a PDF is exported.
export const PDF_FONTS = {
  heading: 'Fraunces',
  text: 'Nunito',
} as const

const FILES = [
  { url: fraunces, family: PDF_FONTS.heading, style: 'normal' },
  { url: frauncesSemiBold, family: PDF_FONTS.heading, style: 'bold' },
  { url: nunito, family: PDF_FONTS.text, style: 'normal' },
] as const

function toBase64(buffer: ArrayBuffer): string {
  let binary = ''
  const bytes = new Uint8Array(buffer)
  const chunk = 0x8000
  for (let start = 0; start < bytes.length; start += chunk) {
    binary += String.fromCharCode(...bytes.subarray(start, start + chunk))
  }
  return btoa(binary)
}

export async function registerPdfFonts(pdf: jsPDF): Promise<void> {
  await Promise.all(
    FILES.map(async ({ url, family, style }) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`Could not load the font ${family}`)
      const fileName = `${family}-${style}.ttf`
      pdf.addFileToVFS(fileName, toBase64(await response.arrayBuffer()))
      pdf.addFont(fileName, family, style)
    }),
  )
}
