import type { jsPDF } from 'jspdf'

import { fitLines, type Measure } from './pdfText'

// Fraunces for headings and Nunito for text; see pdfFonts.ts for the files.
export const MENU_FONTS = {
  heading: 'Fraunces',
  text: 'Nunito',
} as const

const POINTS_PER_MM = 72 / 25.4

// Line box of each font (hhea ascent and descent as a share of the size), so
// text sits in its line the way the browser places it.
const FONT_METRICS = {
  [MENU_FONTS.heading]: { ascent: 0.978, descent: 0.255 },
  [MENU_FONTS.text]: { ascent: 1.011, descent: 0.353 },
}

export type Face = {
  family: (typeof MENU_FONTS)[keyof typeof MENU_FONTS]
  style: 'normal' | 'bold'
  sizeMm: number
  color: string
  // Multiple of the size; the font's own line box when left out.
  lineHeight?: number
  // Extra space between letters, in em.
  letterSpacing?: number
}

export function lineHeightMm(face: Face): number {
  const { ascent, descent } = FONT_METRICS[face.family]
  return face.sizeMm * (face.lineHeight ?? ascent + descent)
}

export function applyFace(pdf: jsPDF, face: Face): void {
  pdf.setFont(face.family, face.style)
  pdf.setFontSize(face.sizeMm * POINTS_PER_MM)
  pdf.setTextColor(face.color)
  pdf.setCharSpace((face.letterSpacing ?? 0) * face.sizeMm)
}

export function measureWith(pdf: jsPDF, face: Face): Measure {
  applyFace(pdf, face)
  const extra = (face.letterSpacing ?? 0) * face.sizeMm
  return (text) => pdf.getTextWidth(text) + extra * text.length
}

export function wrapText(
  pdf: jsPDF,
  face: Face,
  text: string,
  width: number,
  maxLines: number,
): string[] {
  return fitLines(text, width, maxLines, measureWith(pdf, face))
}

// Draws lines from `top` down; `x` is the left edge, or the centre when centred.
export function drawLines(
  pdf: jsPDF,
  face: Face,
  lines: string[],
  x: number,
  top: number,
  align: 'left' | 'center' = 'left',
): void {
  applyFace(pdf, face)
  const { ascent, descent } = FONT_METRICS[face.family]
  const height = lineHeightMm(face)
  const halfLeading = (height - (ascent + descent) * face.sizeMm) / 2

  lines.forEach((line, index) => {
    const baseline = top + index * height + halfLeading + ascent * face.sizeMm
    pdf.text(line, x, baseline, { align })
  })
}
