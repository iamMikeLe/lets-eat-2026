import Cropper from 'react-easy-crop'
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { Button } from '@/shared/components/ui/button'
import type { CropArea, PhotoFrame } from '@/shared/lib/compressImage'

const MIN_ZOOM = 1
const MAX_ZOOM = 3
const ZOOM_STEP = 0.1

type PhotoCropDialogProps = {
  file: File
  frame: PhotoFrame
  onApply: (area: CropArea) => void
  onCancel: () => void
}

// Gives focus back to the element that opened the dialog. The photo input is disabled while
// the cropped photo is being encoded, so wait until it can take focus again.
function restoreFocus(opener: Element | null) {
  if (!(opener instanceof HTMLElement) || !opener.isConnected) return
  if (!opener.matches(':disabled')) {
    opener.focus()
    return
  }
  const observer = new MutationObserver(() => {
    if (!opener.isConnected) {
      observer.disconnect()
    } else if (!opener.matches(':disabled')) {
      observer.disconnect()
      opener.focus()
    }
  })
  observer.observe(opener, { attributes: true, attributeFilter: ['disabled'] })
}

function clampZoom(zoom: number) {
  return Math.min(Math.max(zoom, MIN_ZOOM), MAX_ZOOM)
}

// Lets the user move and zoom a photo inside the frame; reports the framed area in pixels.
export function PhotoCropDialog({
  file,
  frame,
  onApply,
  onCancel,
}: PhotoCropDialogProps) {
  const [photoUrl, setPhotoUrl] = useState('')
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(MIN_ZOOM)
  const [area, setArea] = useState<CropArea | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<Element | null>(null)
  const baseId = useId()
  const titleId = `${baseId}-title`
  const hintId = `${baseId}-hint`
  const zoomId = `${baseId}-zoom`

  useEffect(() => {
    const url = URL.createObjectURL(file)
    // The object URL only exists after mount, and is revoked when the file changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPhotoUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    const opener = openerRef.current ?? document.activeElement
    openerRef.current = opener
    dialogRef.current?.focus()
    return () => restoreFocus(opener)
  }, [])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onCancel()
    } else if (event.key === '+' || event.key === '=') {
      setZoom((current) => clampZoom(current + ZOOM_STEP))
    } else if (event.key === '-') {
      setZoom((current) => clampZoom(current - ZOOM_STEP))
    } else if (event.key === 'Tab') {
      // Keep keyboard focus inside the dialog.
      const focusable = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex="0"]',
        ) ?? [],
      )
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      const isInside = focusable.some((element) => element === active)
      if (event.shiftKey && (!isInside || active === first)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (!isInside || active === last)) {
        event.preventDefault()
        first.focus()
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={hintId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="w-full max-w-lg space-y-4 rounded-2xl border border-border/60 bg-card p-4 text-card-foreground shadow-lg outline-none"
      >
        <h2 id={titleId} className="text-lg font-semibold">
          Crop photo
        </h2>
        <p id={hintId} className="text-sm text-muted-foreground">
          Drag the photo to choose what shows in the frame. Arrow keys move it;
          + and - zoom.
        </p>
        <div
          role="group"
          aria-label="Photo frame"
          className="relative h-72 w-full overflow-hidden rounded-xl bg-muted sm:h-96"
        >
          {photoUrl ? (
            <Cropper
              image={photoUrl}
              crop={crop}
              zoom={zoom}
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
              aspect={frame.aspect}
              keyboardStep={10}
              cropperProps={{
                'aria-label': 'Photo position, use arrow keys to move',
              }}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_percent, pixels) => setArea(pixels)}
            />
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor={zoomId} className="text-sm font-semibold">
            Zoom
          </label>
          <input
            id={zoomId}
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={ZOOM_STEP}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="w-full accent-primary"
          />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!area}
            onClick={() => area && onApply(area)}
          >
            Apply
          </Button>
        </div>
      </div>
    </div>
  )
}
