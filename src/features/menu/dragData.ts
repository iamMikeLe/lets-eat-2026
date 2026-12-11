import type { Recipe } from '@/features/recipes/types'

export type LibraryDrag = { type: 'library'; dish: Recipe }
export type SlotDrag = { type: 'slot'; index: number; dish: Recipe }

type DragSubject = { data: { current?: unknown } }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isDish(value: unknown): value is Recipe {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string'
  )
}

export function isLibraryDrag(data: unknown): data is LibraryDrag {
  return isRecord(data) && data.type === 'library' && isDish(data.dish)
}

export function isSlotDrag(data: unknown): data is SlotDrag {
  return (
    isRecord(data) &&
    data.type === 'slot' &&
    typeof data.index === 'number' &&
    isDish(data.dish)
  )
}

export function dropIndex(data: unknown): number | undefined {
  return isRecord(data) && typeof data.index === 'number'
    ? data.index
    : undefined
}

function dragName(subject: DragSubject): string {
  const data = subject.data.current
  return isLibraryDrag(data) || isSlotDrag(data) ? data.dish.name : 'dish'
}

function slotName(subject: DragSubject): string {
  const index = dropIndex(subject.data.current)
  return index === undefined ? 'nothing' : `slot ${index + 1}`
}

// Screen-reader messages in words, instead of dnd-kit's internal ids.
export const dragAnnouncements = {
  onDragStart: ({ active }: { active: DragSubject }) =>
    `Picked up ${dragName(active)}.`,
  onDragOver: ({
    active,
    over,
  }: {
    active: DragSubject
    over: DragSubject | null
  }) =>
    over
      ? `${dragName(active)} is over ${slotName(over)}.`
      : `${dragName(active)} is not over a slot.`,
  onDragEnd: ({
    active,
    over,
  }: {
    active: DragSubject
    over: DragSubject | null
  }) =>
    over
      ? `Placed ${dragName(active)} in ${slotName(over)}.`
      : `${dragName(active)} was dropped outside the page.`,
  onDragCancel: ({ active }: { active: DragSubject }) =>
    `Moving ${dragName(active)} was cancelled.`,
}
