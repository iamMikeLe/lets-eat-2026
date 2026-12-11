// The menu page geometry, in millimetres. The preview draws from it and the
// PDF export reuses it, so the two always agree.

export type MenuLayout = 'pictures' | 'descriptions'

export type Rect = { x: number; y: number; width: number; height: number }

export type SlotLayout = {
  slot: Rect
  photo: Rect
  // Only the descriptions layout has a text block next to the photo.
  text?: Rect
}

export const PAGE_WIDTH_MM = 210
export const PAGE_HEIGHT_MM = 297
export const MARGIN_MM = 14

const CONTENT_WIDTH = PAGE_WIDTH_MM - 2 * MARGIN_MM

export const TITLE_RECT: Rect = {
  x: MARGIN_MM,
  y: MARGIN_MM,
  width: CONTENT_WIDTH,
  height: 14,
}
export const SUBTITLE_RECT: Rect = { ...TITLE_RECT, y: 28, height: 7 }
export const DIVIDER_RECT: Rect = { ...TITLE_RECT, y: 37, height: 5 }
export const FOOTER_RECT: Rect = {
  x: MARGIN_MM,
  y: PAGE_HEIGHT_MM - MARGIN_MM - 9,
  width: CONTENT_WIDTH,
  height: 9,
}
export const BODY_RECT: Rect = {
  x: MARGIN_MM,
  y: 48,
  width: CONTENT_WIDTH,
  height: FOOTER_RECT.y - 4 - 48,
}

const ROW_GAP = 6
const COLUMN_GAP = 8
const NAME_HEIGHT = 12
const PHOTO_SHARE = 0.45

// Type sizes in millimetres, so the PDF can convert them to points.
export const TYPE_MM = {
  title: 11,
  subtitle: 3.6,
  pictureName: 4.2,
  descriptionName: 5.2,
  description: 3.4,
  tags: 2.6,
  footer: 3,
}
export const DESCRIPTION_LINE_HEIGHT = 1.45
export const DESCRIPTION_MAX_LINES = 6
export const NAME_MAX_LINES = 2
export const PHOTO_RADIUS_MM = 2

// Spacing shared by the preview and the PDF.
export const NAME_OFFSET_MM = 2
export const TEXT_GAP_MM = 1.5
export const PICTURE_NAME_LINE_HEIGHT = 1.2
export const DESCRIPTION_NAME_LINE_HEIGHT = 1.15
export const TAG_LETTER_SPACING_EM = 0.08
export const INITIAL_SIZE_MM = 14
export const DIVIDER_ARM_MM = 20
export const DIVIDER_GAP_MM = 2
export const DIVIDER_GLYPH_MM = 3
export const FOOTER_PADDING_MM = 2

export const PAPER = {
  background: '#FBF7F0',
  text: '#3B2A1E',
  mutedText: '#6B5744',
  rule: '#CDBDA6',
  placeholder: '#EADBC3',
} as const

export function slotCount(layout: MenuLayout): number {
  return layout === 'pictures' ? 6 : 3
}

function picturesLayout(): SlotLayout[] {
  const width = (BODY_RECT.width - COLUMN_GAP) / 2
  const height = (BODY_RECT.height - 2 * ROW_GAP) / 3

  return Array.from({ length: 6 }, (_, index) => {
    const slot: Rect = {
      x: BODY_RECT.x + (index % 2) * (width + COLUMN_GAP),
      y: BODY_RECT.y + Math.floor(index / 2) * (height + ROW_GAP),
      width,
      height,
    }
    return { slot, photo: { ...slot, height: height - NAME_HEIGHT } }
  })
}

function descriptionsLayout(): SlotLayout[] {
  const height = (BODY_RECT.height - 2 * ROW_GAP) / 3
  const photoWidth = BODY_RECT.width * PHOTO_SHARE
  const textWidth = BODY_RECT.width - photoWidth - COLUMN_GAP
  const photoHeight = height - 10

  return Array.from({ length: 3 }, (_, index) => {
    const y = BODY_RECT.y + index * (height + ROW_GAP)
    const isMirrored = index % 2 === 1
    const photoX = isMirrored
      ? BODY_RECT.x + BODY_RECT.width - photoWidth
      : BODY_RECT.x
    const textX = isMirrored
      ? BODY_RECT.x
      : BODY_RECT.x + photoWidth + COLUMN_GAP

    return {
      slot: { x: BODY_RECT.x, y, width: BODY_RECT.width, height },
      photo: { x: photoX, y: y + 5, width: photoWidth, height: photoHeight },
      text: { x: textX, y: y + 5, width: textWidth, height: photoHeight },
    }
  })
}

export function slotLayouts(layout: MenuLayout): SlotLayout[] {
  return layout === 'pictures' ? picturesLayout() : descriptionsLayout()
}

// The thin rules between description rows, centred in the gap between rows.
export function rowDividerYs(): number[] {
  const height = (BODY_RECT.height - 2 * ROW_GAP) / 3
  return [0, 1].map(
    (index) =>
      BODY_RECT.y + (index + 1) * height + index * ROW_GAP + ROW_GAP / 2,
  )
}
