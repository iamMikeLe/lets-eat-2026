import { describe, expect, it } from 'vitest'

import { PAGE_WIDTH_MM } from './layout'
import { mm, rectStyle } from './paper'

describe('mm', () => {
  it('turns millimetres into a share of the page width', () => {
    expect(mm(PAGE_WIDTH_MM)).toBe('100cqw')
    expect(mm(PAGE_WIDTH_MM / 2)).toBe('50cqw')
    expect(mm(0)).toBe('0cqw')
  })
})

describe('rectStyle', () => {
  const rect = { x: 21, y: 42, width: 105, height: 63 }

  it('places the rectangle absolutely on the page', () => {
    expect(rectStyle(rect)).toEqual({
      position: 'absolute',
      left: '10cqw',
      top: '20cqw',
      width: '50cqw',
      height: '30cqw',
    })
  })

  it('measures from the given origin', () => {
    const origin = { x: 21, y: 21, width: 0, height: 0 }

    expect(rectStyle(rect, origin)).toMatchObject({
      left: '0cqw',
      top: '10cqw',
    })
  })
})
