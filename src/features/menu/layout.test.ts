import { describe, expect, it } from 'vitest'

import {
  BODY_RECT,
  PAGE_HEIGHT_MM,
  PAGE_WIDTH_MM,
  slotCount,
  slotLayouts,
  type Rect,
} from './layout'

function overlaps(a: Rect, b: Rect) {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  )
}

describe('menu layout', () => {
  it('uses an A4 portrait page', () => {
    expect([PAGE_WIDTH_MM, PAGE_HEIGHT_MM]).toEqual([210, 297])
  })

  it('has 6 slots for pictures only and 3 with descriptions', () => {
    expect(slotCount('pictures')).toBe(6)
    expect(slotCount('descriptions')).toBe(3)
    expect(slotLayouts('pictures')).toHaveLength(6)
    expect(slotLayouts('descriptions')).toHaveLength(3)
  })

  it.each(['pictures', 'descriptions'] as const)(
    'keeps every %s slot inside the body without overlaps',
    (layout) => {
      const slots = slotLayouts(layout)
      for (const { slot } of slots) {
        expect(slot.x).toBeGreaterThanOrEqual(BODY_RECT.x)
        expect(slot.y).toBeGreaterThanOrEqual(BODY_RECT.y)
        expect(slot.x + slot.width).toBeLessThanOrEqual(
          BODY_RECT.x + BODY_RECT.width + 0.001,
        )
        expect(slot.y + slot.height).toBeLessThanOrEqual(
          BODY_RECT.y + BODY_RECT.height + 0.001,
        )
      }
      slots.forEach((first, index) => {
        slots.slice(index + 1).forEach((second) => {
          expect(overlaps(first.slot, second.slot)).toBe(false)
        })
      })
    },
  )

  it('zig-zags the photo in the descriptions layout', () => {
    const [first, second, third] = slotLayouts('descriptions')
    expect(first.photo.x).toBeLessThan(first.text!.x)
    expect(second.photo.x).toBeGreaterThan(second.text!.x)
    expect(third.photo.x).toBeLessThan(third.text!.x)
  })

  it('gives the pictures layout no text block', () => {
    expect(slotLayouts('pictures')[0].text).toBeUndefined()
  })
})
