import { useDraggable } from '@dnd-kit/core'

import type { Recipe } from '@/features/recipes/types'
import { cn } from '@/shared/lib/utils'

type LibraryCardProps = {
  dish: Recipe
  isPlaced: boolean
  isSelected: boolean
  onSelect: (dish: Recipe) => void
}

export function LibraryCard({
  dish,
  isPlaced,
  isSelected,
  onSelect,
}: LibraryCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `dish:${dish.id}`,
    data: { type: 'library', dish },
    disabled: isPlaced,
  })

  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      type="button"
      aria-pressed={isSelected}
      disabled={isPlaced}
      onClick={() => onSelect(dish)}
      className={cn(
        'relative flex min-w-0 flex-col overflow-hidden [overflow-wrap:anywhere] rounded-lg border border-border bg-card text-left shadow-warm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring enabled:cursor-grab enabled:hover:bg-muted',
        isSelected && 'ring-2 ring-primary',
        isPlaced && 'opacity-60',
        isDragging && 'opacity-40',
      )}
    >
      <span className="relative block aspect-[4/3] w-full bg-muted">
        {dish.imageUrl ? (
          <img
            src={dish.imageUrl}
            alt=""
            loading="lazy"
            draggable={false}
            className="h-full w-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-accent font-display text-2xl text-accent-foreground"
          >
            {dish.name.charAt(0).toUpperCase()}
          </span>
        )}
      </span>
      <span className="line-clamp-2 p-2 text-sm font-semibold">
        {dish.name}
      </span>
      {isPlaced ? ' ' : null}
      {isPlaced ? (
        <span className="absolute left-2 top-2 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
          On the page
        </span>
      ) : null}
    </button>
  )
}
