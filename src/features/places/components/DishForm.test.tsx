import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { applyCrop } from '@/test/applyCrop'

import { DishForm } from './DishForm'

const uploadImage = vi.fn()
const deleteImage = vi.fn()

vi.mock('@/features/places/hooks', () => ({
  useUploadPlaceImage: () => ({ mutateAsync: uploadImage }),
  useDeletePlaceImage: () => ({ mutateAsync: deleteImage }),
}))

vi.mock('@/shared/lib/compressImage', () => import('@/test/cropImageMock'))

function renderWithQuery(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  )
}

describe('DishForm', () => {
  it('points each label at its own input when two forms are open', async () => {
    const user = userEvent.setup()
    renderWithQuery(
      <>
        <DishForm
          submitLabel="Add dish"
          isSubmitting={false}
          onCancel={() => {}}
          onSubmit={() => {}}
        />
        <DishForm
          initialValues={{ description: 'Ramen', rating: 4 }}
          submitLabel="Save"
          isSubmitting={false}
          onCancel={() => {}}
          onSubmit={() => {}}
        />
      </>,
    )

    const names = screen.getAllByLabelText('Dish name')
    const ratings = screen.getAllByLabelText('Rating (1-5)')
    expect(names).toHaveLength(2)
    expect(names[0]).not.toBe(names[1])
    await user.click(screen.getAllByText('Dish name')[1])
    expect(names[1]).toHaveFocus()
    await user.click(screen.getAllByText('Rating (1-5)')[0])
    expect(ratings[0]).toHaveFocus()
  })

  it('shows the name and rating messages', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    renderWithQuery(
      <DishForm
        submitLabel="Add dish"
        isSubmitting={false}
        onCancel={() => {}}
        onSubmit={onSubmit}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add dish' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dish name is required.',
    )

    await user.type(screen.getByLabelText('Dish name'), 'Ramen')
    await user.type(screen.getByLabelText('Rating (1-5)'), '7')
    await user.click(screen.getByRole('button', { name: 'Add dish' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Rating must be between 1 and 5.',
    )
    expect(screen.getByLabelText('Rating (1-5)')).toBeInvalid()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('deletes the photo it uploaded when saving the dish fails', async () => {
    uploadImage.mockResolvedValue('https://cdn.example/new.jpg')
    deleteImage.mockResolvedValue(undefined)
    const user = userEvent.setup()
    renderWithQuery(
      <DishForm
        submitLabel="Add dish"
        isSubmitting={false}
        onCancel={() => {}}
        onSubmit={() => Promise.reject(new Error('save failed'))}
      />,
    )

    await user.type(screen.getByLabelText('Dish name'), 'Ramen')
    await user.type(screen.getByLabelText('Rating (1-5)'), '4')
    await user.upload(
      screen.getByLabelText('Photo'),
      new File(['x'], 'ramen.png', { type: 'image/png' }),
    )
    await applyCrop(user)
    await screen.findByAltText('Dish preview')
    await user.click(screen.getByRole('button', { name: 'Add dish' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save the dish. Please try again.',
    )
    expect(deleteImage).toHaveBeenCalledWith('https://cdn.example/new.jpg')
  })

  it('opens the crop editor for a chosen photo and previews the cropped result', async () => {
    const user = userEvent.setup()
    renderWithQuery(
      <DishForm
        submitLabel="Add dish"
        isSubmitting={false}
        onCancel={() => {}}
        onSubmit={() => {}}
      />,
    )

    await user.upload(
      screen.getByLabelText('Photo'),
      new File(['x'], 'ramen.png', { type: 'image/png' }),
    )
    expect(
      await screen.findByRole('dialog', { name: 'Crop photo' }),
    ).toBeInTheDocument()
    expect(screen.queryByAltText('Dish preview')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(await screen.findByAltText('Dish preview')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the current photo when the crop is cancelled', async () => {
    const user = userEvent.setup()
    renderWithQuery(
      <DishForm
        initialValues={{
          description: 'Ramen',
          rating: 4,
          imageUrl: 'https://cdn.example/old.jpg',
        }}
        submitLabel="Save"
        isSubmitting={false}
        onCancel={() => {}}
        onSubmit={() => {}}
      />,
    )

    await user.upload(
      screen.getByLabelText('Photo'),
      new File(['x'], 'new.png', { type: 'image/png' }),
    )
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByAltText('Dish preview')).toHaveAttribute(
      'src',
      'https://cdn.example/old.jpg',
    )
  })

  it('returns focus to the photo input when the crop is cancelled', async () => {
    const user = userEvent.setup()
    renderWithQuery(
      <DishForm
        submitLabel="Add dish"
        isSubmitting={false}
        onCancel={() => {}}
        onSubmit={() => {}}
      />,
    )
    const photoInput = screen.getByLabelText('Photo')

    // The input has focus when a photo is chosen in a browser.
    photoInput.focus()
    fireEvent.change(photoInput, {
      target: { files: [new File(['x'], 'ramen.png', { type: 'image/png' })] },
    })
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    await waitFor(() => expect(photoInput).toHaveFocus())
  })

  it('returns focus to the photo input once the applied crop is processed', async () => {
    const user = userEvent.setup()
    renderWithQuery(
      <DishForm
        submitLabel="Add dish"
        isSubmitting={false}
        onCancel={() => {}}
        onSubmit={() => {}}
      />,
    )
    const photoInput = screen.getByLabelText('Photo')

    // The input has focus when a photo is chosen in a browser.
    photoInput.focus()
    fireEvent.change(photoInput, {
      target: { files: [new File(['x'], 'ramen.png', { type: 'image/png' })] },
    })
    await applyCrop(user)
    await screen.findByAltText('Dish preview')

    await waitFor(() => expect(photoInput).toHaveFocus())
  })
})
