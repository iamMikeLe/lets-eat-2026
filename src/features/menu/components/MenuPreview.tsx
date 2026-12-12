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

const inPlaceInput =
  'absolute w-full border-0 bg-transparent p-0 text-center outline-none placeholder:opacity-50 hover:ring-1 hover:ring-input focus-visible:ring-2 focus-visible:ring-ring'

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

  return (
    <section
      aria-label="Menu page preview"
      className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-sm font-sans shadow-warm"
      style={pageStyle}
    >
      <input
        aria-label="Menu title"
        value={title}
        placeholder="Menu"
        onChange={(event) => onTitleChange(event.target.value)}
        className={`${inPlaceInput} font-display font-semibold`}
        style={{
          ...rectStyle(TITLE_RECT),
          fontSize: mm(TYPE_MM.title),
          color: PAPER.text,
        }}
      />
      <input
        aria-label="Menu subtitle"
        value={subtitle}
        placeholder="Occasion and date"
        onChange={(event) => onSubtitleChange(event.target.value)}
        className={inPlaceInput}
        style={{
          ...rectStyle(SUBTITLE_RECT),
          fontSize: mm(TYPE_MM.subtitle),
          color: PAPER.mutedText,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute flex items-center justify-center"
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
