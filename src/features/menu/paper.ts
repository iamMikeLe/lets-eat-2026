import type { CSSProperties } from 'react'

import { PAGE_WIDTH_MM, type Rect } from './layout'

const ORIGIN: Rect = { x: 0, y: 0, width: 0, height: 0 }

// The preview page is a size container, so 1 mm is a fixed share of its width.
export function mm(value: number): string {
  return `${(value * 100) / PAGE_WIDTH_MM}cqw`
}

export function rectStyle(rect: Rect, origin: Rect = ORIGIN): CSSProperties {
  return {
    position: 'absolute',
    left: mm(rect.x - origin.x),
    top: mm(rect.y - origin.y),
    width: mm(rect.width),
    height: mm(rect.height),
  }
}

export function clampStyle(lines: number): CSSProperties {
  return {
    display: '-webkit-box',
    WebkitLineClamp: lines,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  }
}
