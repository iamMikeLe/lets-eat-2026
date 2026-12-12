import { jsPDF } from 'jspdf'

import type { Recipe } from '@/features/recipes/types'
import { PDF_FONTS, registerPdfFonts } from '@/shared/lib/pdfFonts'

import {
  DIVIDER_ARM_MM,
  DIVIDER_GAP_MM,
  DIVIDER_GLYPH_MM,
  DIVIDER_RECT,
  FOOTER_PADDING_MM,
  FOOTER_RECT,
  PAGE_HEIGHT_MM,
  PAGE_WIDTH_MM,
  PAPER,
  SUBTITLE_RECT,
  TITLE_RECT,
  TYPE_MM,
  rowDividerYs,
  slotLayouts,
  type MenuLayout,
  type Rect,
} from './layout'
import { drawLines, lineHeightMm, wrapText, type Face } from './pdfDraw'
import { drawDishText, drawPhoto } from './pdfDish'
import { cropPhoto } from './photoCrop'

// The diamond's half-width as a share of the divider glyph.
const DIAMOND_SHARE = 0.4

export type MenuDocument = {
  layout: MenuLayout
  title: string
  subtitle: string
  slots: (Recipe | null)[]
}

export type MenuPdf = { pdf: jsPDF; missingPhotos: string[] }

const RULE_WIDTH_MM = 0.15

const titleFace: Face = {
  family: PDF_FONTS.heading,
  style: 'bold',
  sizeMm: TYPE_MM.title,
  color: PAPER.text,
}
const subtitleFace: Face = {
  family: PDF_FONTS.text,
  style: 'normal',
  sizeMm: TYPE_MM.subtitle,
  color: PAPER.mutedText,
}
const footerFace: Face = {
  family: PDF_FONTS.text,
  style: 'normal',
  sizeMm: TYPE_MM.footer,
  color: PAPER.mutedText,
}

export function menuFileName(title: string, date: Date = new Date()): string {
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
  return slug ? `menu-${slug}-${day}.pdf` : `menu-${day}.pdf`
}

function drawRule(pdf: jsPDF, x1: number, x2: number, y: number): void {
  pdf.setDrawColor(PAPER.rule)
  pdf.setLineWidth(RULE_WIDTH_MM)
  pdf.line(x1, y, x2, y)
}

// A single centred line in a box, cut with an ellipsis when it is too wide.
function drawCentredLine(pdf: jsPDF, face: Face, text: string, box: Rect) {
  const [line] = wrapText(pdf, face, text, box.width, 1)
  if (!line) return
  drawLines(
    pdf,
    face,
    [line],
    box.x + box.width / 2,
    box.y + (box.height - lineHeightMm(face)) / 2,
    'center',
  )
}

function drawDivider(pdf: jsPDF): void {
  const centreX = DIVIDER_RECT.x + DIVIDER_RECT.width / 2
  const centreY = DIVIDER_RECT.y + DIVIDER_RECT.height / 2
  const diamond = DIVIDER_GLYPH_MM * DIAMOND_SHARE
  const gap = DIVIDER_GAP_MM
  const arm = DIVIDER_ARM_MM

  drawRule(pdf, centreX - diamond - gap - arm, centreX - diamond - gap, centreY)
  drawRule(pdf, centreX + diamond + gap, centreX + diamond + gap + arm, centreY)
  pdf.setFillColor(PAPER.mutedText)
  pdf.lines(
    [
      [diamond, diamond],
      [-diamond, diamond],
      [-diamond, -diamond],
      [diamond, -diamond],
    ],
    centreX,
    centreY - diamond,
    [1, 1],
    'F',
    true,
  )
}

function drawFrame(pdf: jsPDF, menu: MenuDocument): void {
  pdf.setFillColor(PAPER.background)
  pdf.rect(0, 0, PAGE_WIDTH_MM, PAGE_HEIGHT_MM, 'F')

  drawCentredLine(pdf, titleFace, menu.title, TITLE_RECT)
  drawCentredLine(pdf, subtitleFace, menu.subtitle, SUBTITLE_RECT)
  drawDivider(pdf)

  if (menu.layout === 'descriptions') {
    for (const y of rowDividerYs()) {
      drawRule(pdf, DIVIDER_RECT.x, DIVIDER_RECT.x + DIVIDER_RECT.width, y)
    }
  }

  drawRule(pdf, FOOTER_RECT.x, FOOTER_RECT.x + FOOTER_RECT.width, FOOTER_RECT.y)
  drawLines(
    pdf,
    footerFace,
    ['Eat with Mike'],
    FOOTER_RECT.x + FOOTER_RECT.width / 2,
    FOOTER_RECT.y + FOOTER_PADDING_MM,
    'center',
  )
}

// Builds the one A4 page in millimetres, from the same geometry as the preview.
export async function buildMenuPdf(menu: MenuDocument): Promise<MenuPdf> {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
  await registerPdfFonts(pdf)

  const parts = slotLayouts(menu.layout)
  const photos = await Promise.all(
    parts.map(async (slotParts, index) => {
      const dish = menu.slots[index]
      return dish?.imageUrl ? cropPhoto(dish.imageUrl, slotParts.photo) : null
    }),
  )

  drawFrame(pdf, menu)

  const missingPhotos: string[] = []
  parts.forEach((slotParts, index) => {
    const dish = menu.slots[index]
    if (!dish) return
    const photo = photos[index] ?? null
    if (!photo) missingPhotos.push(dish.name)
    drawPhoto(pdf, dish, slotParts.photo, photo)
    drawDishText(pdf, dish, menu.layout, slotParts)
  })

  return { pdf, missingPhotos }
}

export async function exportMenuToPdf(
  menu: MenuDocument,
): Promise<{ missingPhotos: string[] }> {
  const { pdf, missingPhotos } = await buildMenuPdf(menu)
  pdf.save(menuFileName(menu.title))
  return { missingPhotos }
}
