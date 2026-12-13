import type { jsPDF } from 'jspdf'

import type { Recipe } from '@/features/recipes/types'
import { PDF_FONTS } from '@/shared/lib/pdfFonts'

import {
  DESCRIPTION_LINE_HEIGHT,
  DESCRIPTION_MAX_LINES,
  DESCRIPTION_NAME_LINE_HEIGHT,
  INITIAL_SIZE_MM,
  NAME_OFFSET_MM,
  PICTURE_NAME_LINE_HEIGHT,
  TAG_LETTER_SPACING_EM,
  TEXT_GAP_MM,
  NAME_MAX_LINES,
  PAPER,
  PHOTO_RADIUS_MM,
  TYPE_MM,
  type MenuLayout,
  type Rect,
  type SlotLayout,
} from './layout'
import { drawLines, lineHeightMm, wrapText, type Face } from './pdfDraw'

const pictureName: Face = {
  family: PDF_FONTS.heading,
  style: 'normal',
  sizeMm: TYPE_MM.pictureName,
  color: PAPER.text,
  lineHeight: PICTURE_NAME_LINE_HEIGHT,
}
const descriptionName: Face = {
  family: PDF_FONTS.heading,
  style: 'bold',
  sizeMm: TYPE_MM.descriptionName,
  color: PAPER.text,
  lineHeight: DESCRIPTION_NAME_LINE_HEIGHT,
}
const tags: Face = {
  family: PDF_FONTS.text,
  style: 'normal',
  sizeMm: TYPE_MM.tags,
  color: PAPER.mutedText,
  letterSpacing: TAG_LETTER_SPACING_EM,
}
const description: Face = {
  family: PDF_FONTS.text,
  style: 'normal',
  sizeMm: TYPE_MM.description,
  color: PAPER.text,
  lineHeight: DESCRIPTION_LINE_HEIGHT,
}
const initial: Face = {
  family: PDF_FONTS.heading,
  style: 'normal',
  sizeMm: INITIAL_SIZE_MM,
  color: PAPER.mutedText,
  lineHeight: 1,
}

// The cropped photo, or the tinted block with the dish's initial.
export function drawPhoto(
  pdf: jsPDF,
  dish: Recipe,
  frame: Rect,
  croppedPhoto: string | null,
): void {
  if (croppedPhoto) {
    pdf.addImage(
      croppedPhoto,
      'JPEG',
      frame.x,
      frame.y,
      frame.width,
      frame.height,
    )
    return
  }

  pdf.setFillColor(PAPER.placeholder)
  pdf.roundedRect(
    frame.x,
    frame.y,
    frame.width,
    frame.height,
    PHOTO_RADIUS_MM,
    PHOTO_RADIUS_MM,
    'F',
  )
  drawLines(
    pdf,
    initial,
    [dish.name.charAt(0).toUpperCase()],
    frame.x + frame.width / 2,
    frame.y + (frame.height - lineHeightMm(initial)) / 2,
    'center',
  )
}

type Block = { face: Face; lines: string[] }

function descriptionBlocks(pdf: jsPDF, dish: Recipe, width: number): Block[] {
  const blocks: Block[] = [
    {
      face: descriptionName,
      lines: wrapText(pdf, descriptionName, dish.name, width, NAME_MAX_LINES),
    },
  ]
  if (dish.tags.length > 0) {
    const text = dish.tags.join(' · ').toUpperCase()
    blocks.push({ face: tags, lines: wrapText(pdf, tags, text, width, 1) })
  }
  if (dish.description) {
    blocks.push({
      face: description,
      lines: wrapText(
        pdf,
        description,
        dish.description,
        width,
        DESCRIPTION_MAX_LINES,
      ),
    })
  }
  return blocks
}

// The text of one dish, laid out as the preview does: the name under the photo
// when pictures only, or a block centred beside it with descriptions.
export function drawDishText(
  pdf: jsPDF,
  dish: Recipe,
  layout: MenuLayout,
  parts: SlotLayout,
): void {
  if (layout === 'pictures') {
    const lines = wrapText(
      pdf,
      pictureName,
      dish.name,
      parts.slot.width,
      NAME_MAX_LINES,
    )
    drawLines(
      pdf,
      pictureName,
      lines,
      parts.slot.x + parts.slot.width / 2,
      parts.slot.y + parts.photo.height + NAME_OFFSET_MM,
      'center',
    )
    return
  }

  const area = parts.text
  if (!area) return
  const blocks = descriptionBlocks(pdf, dish, area.width)
  const heights = blocks.map(
    ({ face, lines }) => lines.length * lineHeightMm(face),
  )
  const total =
    heights.reduce((sum, height) => sum + height, 0) +
    TEXT_GAP_MM * (blocks.length - 1)

  let top = area.y + (area.height - total) / 2
  blocks.forEach(({ face, lines }, index) => {
    drawLines(pdf, face, lines, area.x, top)
    top += (heights[index] ?? 0) + TEXT_GAP_MM
  })
}
