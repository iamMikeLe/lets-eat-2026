import type { Recipe } from '@/features/recipes/types'

import { INITIAL_SIZE_MM, PAPER, PHOTO_RADIUS_MM } from '../layout'
import { mm } from '../paper'

type PaperPhotoProps = { dish: Recipe }

// Centre-cropped photo, or a tinted block with the dish's initial.
export function PaperPhoto({ dish }: PaperPhotoProps) {
  return (
    <div
      className="flex h-full w-full items-center justify-center overflow-hidden font-display"
      style={{
        background: PAPER.placeholder,
        color: PAPER.mutedText,
        borderRadius: mm(PHOTO_RADIUS_MM),
        fontSize: mm(INITIAL_SIZE_MM),
      }}
    >
      {dish.imageUrl ? (
        <img
          src={dish.imageUrl}
          alt=""
          className="h-full w-full object-cover"
          draggable={false}
        />
      ) : (
        <span aria-hidden="true">{dish.name.charAt(0).toUpperCase()}</span>
      )}
    </div>
  )
}
