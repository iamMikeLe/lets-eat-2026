import type { Recipe } from '@/features/recipes/types'

import {
  DESCRIPTION_LINE_HEIGHT,
  DESCRIPTION_MAX_LINES,
  NAME_MAX_LINES,
  PAPER,
  TYPE_MM,
  type MenuLayout,
  type SlotLayout,
} from '../layout'
import { clampStyle, mm, rectStyle } from '../paper'
import { PaperPhoto } from './PaperPhoto'

type DishOnPaperProps = {
  dish: Recipe
  layout: MenuLayout
  parts: SlotLayout
}

// One dish as it prints: positions are relative to the slot's own rectangle.
export function DishOnPaper({ dish, layout, parts }: DishOnPaperProps) {
  if (layout === 'pictures') {
    return (
      <>
        <div style={rectStyle(parts.photo, parts.slot)}>
          <PaperPhoto dish={dish} />
        </div>
        <p
          className="absolute m-0 text-center font-display"
          style={{
            ...clampStyle(NAME_MAX_LINES),
            position: 'absolute',
            left: 0,
            width: mm(parts.slot.width),
            top: mm(parts.photo.height + 2),
            fontSize: mm(TYPE_MM.pictureName),
            lineHeight: 1.2,
            color: PAPER.text,
          }}
        >
          {dish.name}
        </p>
      </>
    )
  }

  const text = parts.text
  return (
    <>
      <div style={rectStyle(parts.photo, parts.slot)}>
        <PaperPhoto dish={dish} />
      </div>
      {text ? (
        <div
          className="flex flex-col justify-center"
          style={{ ...rectStyle(text, parts.slot), gap: mm(1.5) }}
        >
          <h3
            className="m-0 font-display font-semibold"
            style={{
              ...clampStyle(NAME_MAX_LINES),
              fontSize: mm(TYPE_MM.descriptionName),
              lineHeight: 1.15,
              color: PAPER.text,
            }}
          >
            {dish.name}
          </h3>
          {dish.tags.length > 0 ? (
            <p
              className="m-0 uppercase"
              style={{
                ...clampStyle(1),
                fontSize: mm(TYPE_MM.tags),
                letterSpacing: '0.08em',
                color: PAPER.mutedText,
              }}
            >
              {dish.tags.join(' · ')}
            </p>
          ) : null}
          {dish.description ? (
            <p
              className="m-0 font-sans"
              style={{
                ...clampStyle(DESCRIPTION_MAX_LINES),
                fontSize: mm(TYPE_MM.description),
                lineHeight: DESCRIPTION_LINE_HEIGHT,
                color: PAPER.text,
              }}
            >
              {dish.description}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
