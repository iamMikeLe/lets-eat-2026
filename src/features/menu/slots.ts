import type { Recipe } from '@/features/recipes/types'

export type Slots = (Recipe | null)[]

// Puts a dish in a slot. Without `fromIndex` the dish comes from the library
// (a dish already on the page stays where it is); with it, the two slots swap.
export function placeDish(
  slots: Slots,
  index: number,
  dish: Recipe,
  fromIndex?: number,
): Slots {
  if (fromIndex === undefined) {
    if (slots.some((slot) => slot?.id === dish.id)) return slots
    return slots.map((slot, slotIndex) => (slotIndex === index ? dish : slot))
  }

  const next = [...slots]
  next[fromIndex] = slots[index]
  next[index] = slots[fromIndex]
  return next
}

export function removeDish(slots: Slots, index: number): Slots {
  return slots.map((slot, slotIndex) => (slotIndex === index ? null : slot))
}

export function resizeSlots(
  slots: Slots,
  count: number,
): { slots: Slots; removed: Recipe[] } {
  const kept = slots.slice(0, count)
  const padding: Slots = Array.from(
    { length: Math.max(0, count - kept.length) },
    () => null,
  )
  const removed = slots
    .slice(count)
    .filter((slot): slot is Recipe => slot !== null)

  return { slots: [...kept, ...padding], removed }
}
