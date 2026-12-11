import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { useState } from 'react'

import type { Recipe } from '@/features/recipes/types'
import { Button } from '@/shared/components/ui/button'

import { DishLibrary } from '../components/DishLibrary'
import { LayoutToggle } from '../components/LayoutToggle'
import { MenuPreview } from '../components/MenuPreview'
import { dragAnnouncements, isLibraryDrag, isSlotDrag } from '../dragData'
import { slotCount, type MenuLayout } from '../layout'
import {
  applyDrop,
  placeDish,
  removeDish,
  resizeSlots,
  type Slots,
} from '../slots'

const hasDish = (slots: Slots) => slots.some((slot) => slot !== null)

const emptySlots = (layout: MenuLayout): Slots =>
  Array.from({ length: slotCount(layout) }, () => null)

export function MenuBuilderPage() {
  const [layout, setLayout] = useState<MenuLayout>('pictures')
  const [slots, setSlots] = useState<Slots>(() => emptySlots('pictures'))
  const [title, setTitle] = useState('Menu')
  const [subtitle, setSubtitle] = useState('')
  const [pendingDish, setPendingDish] = useState<Recipe | null>(null)
  const [notice, setNotice] = useState('')
  const [draggedDish, setDraggedDish] = useState<Recipe | null>(null)
  const [isExporting, setIsExporting] = useState(false)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // A short hold, so a swipe over the library still scrolls it.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    // Enter stays free for tap-to-place; Space picks up, Space or Enter drops.
    useSensor(KeyboardSensor, {
      keyboardCodes: {
        start: ['Space'],
        cancel: ['Escape'],
        end: ['Space', 'Enter'],
      },
    }),
  )

  const placedIds = new Set(slots.flatMap((slot) => (slot ? [slot.id] : [])))

  function changeLayout(next: MenuLayout) {
    if (next === layout) return
    const result = resizeSlots(slots, slotCount(next))
    setLayout(next)
    setSlots(result.slots)
    setNotice(
      result.removed.length > 0
        ? `Taken off the page: ${result.removed.map((dish) => dish.name).join(', ')}`
        : '',
    )
  }

  async function exportPdf() {
    setIsExporting(true)
    setNotice('')
    try {
      // Loaded on demand: the PDF library and fonts are only needed here.
      const { exportMenuToPdf } = await import('../pdf')
      const { missingPhotos } = await exportMenuToPdf({
        layout,
        slots,
        title,
        subtitle,
      })
      if (missingPhotos.length > 0) {
        setNotice(
          `No photo for: ${missingPhotos.join(', ')}. A placeholder was printed instead.`,
        )
      }
    } catch {
      setNotice('The PDF could not be created. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  function selectDish(dish: Recipe) {
    setNotice('')
    setPendingDish((current) => (current?.id === dish.id ? null : dish))
  }

  function tapSlot(index: number) {
    if (!pendingDish) return
    setSlots((current) => placeDish(current, index, pendingDish))
    setPendingDish(null)
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setDraggedDish(null)
    setNotice('')
    setSlots((current) =>
      applyDrop(current, active.data.current, over?.data.current),
    )
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Menu builder</h1>
          <p className="text-muted-foreground">
            Drag dishes onto the page, or tap a dish and then a slot.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <LayoutToggle value={layout} onChange={changeLayout} />
          <Button onClick={exportPdf} disabled={isExporting || !hasDish(slots)}>
            {isExporting ? 'Exporting…' : 'Export PDF'}
          </Button>
        </div>
      </header>

      <p role="status" className="mb-3 text-sm font-semibold text-foreground">
        {notice}
      </p>

      <DndContext
        sensors={sensors}
        accessibility={{ announcements: dragAnnouncements }}
        onDragStart={({ active }) => {
          setPendingDish(null)
          const data = active.data.current
          setDraggedDish(
            isLibraryDrag(data) || isSlotDrag(data) ? data.dish : null,
          )
        }}
        onDragCancel={() => setDraggedDish(null)}
        onDragEnd={handleDragEnd}
      >
        <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <div className="order-2 lg:order-1">
            {pendingDish ? (
              <div className="mb-3 flex items-center justify-between gap-2 rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
                <span>Tap a slot to place {pendingDish.name}.</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPendingDish(null)}
                >
                  Cancel
                </Button>
              </div>
            ) : null}
            <DishLibrary
              placedIds={placedIds}
              selectedId={pendingDish?.id}
              onSelect={selectDish}
            />
          </div>
          <div className="order-1 lg:order-2">
            <MenuPreview
              layout={layout}
              slots={slots}
              title={title}
              subtitle={subtitle}
              hasPendingDish={pendingDish !== null}
              onTitleChange={setTitle}
              onSubtitleChange={setSubtitle}
              onTapSlot={tapSlot}
              onRemove={(index) =>
                setSlots((current) => removeDish(current, index))
              }
            />
          </div>
        </div>
        <DragOverlay>
          {draggedDish ? (
            <div className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-semibold shadow-warm">
              {draggedDish.name}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </main>
  )
}
