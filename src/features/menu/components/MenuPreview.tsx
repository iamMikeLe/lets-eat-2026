import type { CSSProperties } from 'react'

import type { Recipe } from '@/features/recipes/types'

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
} from '../layout'
import { mm, rectStyle } from '../paper'
import { MenuSlot } from './MenuSlot'

type MenuPreviewProps = {
  layout: MenuLayout
  slots: (Recipe | null)[]
  title: string
  subtitle: string
  hasPendingDish: boolean
  onTitleChange: (title: string) => void
  onSubtitleChange: (subtitle: string) => void
  onTapSlot: (index: number) => void
  onRemove: (index: number) => void
}

// Phones: the box is at least 44px tall, anchored at one edge of the paper's box, and the text is at least 16px
// while editing (smaller makes iOS zoom in), then goes back to paper size.
const inPlaceInput =
  'absolute w-full border-0 bg-transparent p-0 text-center text-[length:var(--paper-size)] outline-none placeholder:opacity-50 hover:ring-1 hover:ring-input focus:text-[length:max(16px,var(--paper-size))] focus-visible:ring-2 focus-visible:ring-ring'

// The title box is anchored at the bottom of its paper box and grows upward into the margin;
// the subtitle box is anchored at the top and grows downward, so the two never overlap.
function inPlaceStyle(
  rect: Rect,
  grows: 'up' | 'down',
  fontMm: number,
  color: string,
): CSSProperties & { '--paper-size': string } {
  return {
    ...rectStyle(rect),
    top: mm(grows === 'up' ? rect.y + rect.height : rect.y),
    transform: grows === 'up' ? 'translateY(-100%)' : undefined,
    height: `max(${mm(rect.height)}, 44px)`,
    '--paper-size': mm(fontMm),
    color,
  }
}

function Rule({ y }: { y: number }) {
  return (
    <div
      aria-hidden="true"
      className="absolute"
      style={{
        left: mm(DIVIDER_RECT.x),
        width: mm(DIVIDER_RECT.width),
        top: mm(y),
        borderTop: `0.5px solid ${PAPER.rule}`,
      }}
    />
  )
}

// The A4 page, drawn to scale: it's always light, like paper.
export function MenuPreview({
  layout,
  slots,
  title,
  subtitle,
  hasPendingDish,
  onTitleChange,
  onSubtitleChange,
  onTapSlot,
  onRemove,
}: MenuPreviewProps) {
  const pageStyle: CSSProperties = {
    containerType: 'inline-size',
    aspectRatio: `${PAGE_WIDTH_MM} / ${PAGE_HEIGHT_MM}`,
    background: PAPER.background,
    color: PAPER.text,
  }

  // lg width cap: 14rem is the app header, the page heading and controls, and the status line.
  return (
    <section
      aria-label="Menu page preview"
      className="relative mx-auto w-full max-w-2xl lg:max-w-[min(42rem,calc((100dvh-14rem)*210/297))] overflow-hidden rounded-sm font-sans shadow-warm"
      style={pageStyle}
    >
      <input
        aria-label="Menu title"
        value={title}
        placeholder="Menu"
        onChange={(event) => onTitleChange(event.target.value)}
        className={`${inPlaceInput} font-display font-semibold`}
        style={inPlaceStyle(TITLE_RECT, 'up', TYPE_MM.title, PAPER.text)}
      />
      <input
        aria-label="Menu subtitle"
        value={subtitle}
        placeholder="Occasion and date"
        onChange={(event) => onSubtitleChange(event.target.value)}
        className={inPlaceInput}
        style={inPlaceStyle(
          SUBTITLE_RECT,
          'down',
          TYPE_MM.subtitle,
          PAPER.mutedText,
        )}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute flex items-center justify-center"
        style={{ ...rectStyle(DIVIDER_RECT), gap: mm(DIVIDER_GAP_MM) }}
      >
        <span
          style={{
            width: mm(DIVIDER_ARM_MM),
            borderTop: `0.5px solid ${PAPER.rule}`,
          }}
        />
        <span
          style={{ color: PAPER.mutedText, fontSize: mm(DIVIDER_GLYPH_MM) }}
        >
          &#10086;
        </span>
        <span
          style={{
            width: mm(DIVIDER_ARM_MM),
            borderTop: `0.5px solid ${PAPER.rule}`,
          }}
        />
      </div>

      {layout === 'descriptions'
        ? rowDividerYs().map((y) => <Rule key={y} y={y} />)
        : null}

      {slotLayouts(layout).map((parts, index) => (
        <MenuSlot
          key={`${layout}-${index}`}
          index={index}
          dish={slots[index] ?? null}
          layout={layout}
          parts={parts}
          hasPendingDish={hasPendingDish}
          onTap={onTapSlot}
          onRemove={onRemove}
        />
      ))}

      <Rule y={FOOTER_RECT.y} />
      <p
        className="absolute m-0 text-center"
        style={{
          ...rectStyle(FOOTER_RECT),
          paddingTop: mm(FOOTER_PADDING_MM),
          fontSize: mm(TYPE_MM.footer),
          color: PAPER.mutedText,
        }}
      >
        Eat with Mike
      </p>
    </section>
  )
}
