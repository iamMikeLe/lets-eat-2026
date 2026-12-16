import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { FOOD_PHOTO_FRAME } from '@/shared/lib/compressImage'

import { PhotoCropDialog } from './PhotoCropDialog'
import { STUB_CROP_AREA } from '@/test/cropArea'

function renderDialog() {
  const onApply = vi.fn()
  const onCancel = vi.fn()
  render(
    <PhotoCropDialog
      file={new File(['x'], 'ramen.png', { type: 'image/png' })}
      frame={FOOD_PHOTO_FRAME}
      onApply={onApply}
      onCancel={onCancel}
    />,
  )
  return { onApply, onCancel }
}

describe('PhotoCropDialog', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:photo')
    URL.revokeObjectURL = vi.fn()
  })

  it('is a labelled modal dialog with a zoom slider', () => {
    renderDialog()

    const dialog = screen.getByRole('dialog', { name: 'Crop photo' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('slider', { name: 'Zoom' })).toHaveValue('1')
    expect(
      screen.getByRole('group', { name: /photo frame/i }),
    ).toBeInTheDocument()
  })

  it('applies the framed area', async () => {
    const user = userEvent.setup()
    const { onApply, onCancel } = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(onApply).toHaveBeenCalledWith(STUB_CROP_AREA)
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('cancels with the Cancel button and with Escape', async () => {
    const user = userEvent.setup()
    const { onApply, onCancel } = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.keyboard('{Escape}')

    expect(onCancel).toHaveBeenCalledTimes(2)
    expect(onApply).not.toHaveBeenCalled()
  })

  it('zooms with + and - and stays within the slider range', async () => {
    const user = userEvent.setup()
    renderDialog()
    const slider = screen.getByRole('slider', { name: 'Zoom' })

    await user.keyboard('{+}')
    expect(slider).not.toHaveValue('1')

    await user.keyboard('{-}{-}{-}')
    expect(slider).toHaveValue('1')
  })

  it('zooms with the slider', () => {
    renderDialog()
    const slider = screen.getByRole('slider', { name: 'Zoom' })

    fireEvent.change(slider, { target: { value: '2' } })

    expect(slider).toHaveValue('2')
  })

  it('keeps Tab inside the dialog', async () => {
    const user = userEvent.setup()
    renderDialog()
    const apply = screen.getByRole('button', { name: 'Apply' })

    apply.focus()
    await user.tab()

    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(
      true,
    )
  })

  it('wraps Shift+Tab from the dialog itself to the last control', async () => {
    const user = userEvent.setup()
    renderDialog()

    expect(screen.getByRole('dialog')).toHaveFocus()
    await user.tab({ shift: true })

    expect(screen.getByRole('button', { name: 'Apply' })).toHaveFocus()
  })

  it('returns focus to the element that opened it', async () => {
    const user = userEvent.setup()
    function Host() {
      const [isOpen, setIsOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setIsOpen(true)}>
            Open
          </button>
          {isOpen ? (
            <PhotoCropDialog
              file={new File(['x'], 'a.png', { type: 'image/png' })}
              frame={FOOD_PHOTO_FRAME}
              onApply={() => {}}
              onCancel={() => setIsOpen(false)}
            />
          ) : null}
        </>
      )
    }
    render(<Host />)
    const opener = screen.getByRole('button', { name: 'Open' })

    await user.click(opener)
    await user.keyboard('{Escape}')

    expect(opener).toHaveFocus()
  })

  it('revokes its object URL when it closes', () => {
    const { unmount } = render(
      <PhotoCropDialog
        file={new File(['x'], 'a.png', { type: 'image/png' })}
        frame={FOOD_PHOTO_FRAME}
        onApply={() => {}}
        onCancel={() => {}}
      />,
    )

    unmount()

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:photo')
  })
})
