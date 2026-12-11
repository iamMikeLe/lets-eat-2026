import { useDraggable, useDroppable } from '@dnd-kit/core'
import { X } from 'lucide-react'

import type { Recipe } from '@/features/recipes/types'
import { cn } from '@/shared/lib/utils'

import { PAPER, type MenuLayout, type SlotLayout } from '../layout'
import { rectStyle } from '../paper'
import { DishOnPaper } from './DishOnPaper'

type MenuSlotProps = {
  index: number
  dish: Recipe | null
  layout: MenuLayout
  parts: SlotLayout
  // A library dish is waiting to be placed (tap-to-place).
  hasPendingDish: boolean
  onTap: (index: number) => void
  onRemove: (index: number) => void
}

export function MenuSlot({
  index,
  dish,
  layout,
  parts,
  hasPendingDish,
  onTap,
  onRemove,
}: MenuSlotProps) {
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `slot-drop:${index}`,
    data: { index },
  })
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({
    id: `slot-drag:${index}`,
    data: { type: 'slot', index, dish },
    disabled: dish === null,
  })

  return (
    <div
      ref={setDropRef}
      style={rectStyle(parts.slot)}
      className={cn(
        'rounded-md transition-shadow',
        isOver && 'ring-2 ring-primary',
        isDragging && 'opacity-40',
      )}
    >
      {dish ? (
        <>
          <div
            ref={setDragRef}
            {...attributes}
            {...listeners}
            aria-label={`${dish.name}, slot ${index + 1}. Press space to move it.`}
            onClick={() => hasPendingDish && onTap(index)}
            onKeyDown={(event) => {
              listeners?.onKeyDown?.(event)
              // Enter also ends a keyboard drag; the drop handles that, not a tap.
              if (event.key === 'Enter' && hasPendingDish && !isDragging) {
                onTap(index)
              }
            }}
            className="absolute inset-0 cursor-grab touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <DishOnPaper dish={dish} layout={layout} parts={parts} />
          </div>
          <button
            type="button"
            aria-label={`Remove ${dish.name}`}
            onClick={() => onRemove(index)}
            className="absolute right-1 top-1 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-card text-foreground shadow-warm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </>
      ) : (
        <button
          type="button"
          aria-label={`Empty slot ${index + 1}`}
          onClick={() => onTap(index)}
          className="absolute inset-0 flex items-center justify-center rounded-md border-2 border-dashed p-2 text-center font-sans text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{
            borderColor: PAPER.rule,
            color: PAPER.mutedText,
            background: hasPendingDish ? PAPER.placeholder : undefined,
          }}
        >
          Drop a dish here
        </button>
      )}
    </div>
  )
}
