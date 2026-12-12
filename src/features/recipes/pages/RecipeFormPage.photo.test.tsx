import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { RecipeFormPage } from '@/features/recipes/pages/RecipeFormPage'
import { renderWithProviders } from '@/test/render'

describe('RecipeFormPage photo field', () => {
  it('describes the photo input with its hint, then with the error after a bad file', async () => {
    const user = userEvent.setup({ applyAccept: false })

    renderWithProviders(
      <Routes>
        <Route path="/recipes/new" element={<RecipeFormPage />} />
      </Routes>,
      { route: '/recipes/new' },
    )

    const photoInput = await screen.findByLabelText('Photo')
    expect(photoInput).toHaveAccessibleDescription(/Upload a meal photo/)

    await user.upload(
      photoInput,
      new File(['text'], 'notes.txt', { type: 'text/plain' }),
    )

    expect(photoInput).toHaveAccessibleDescription(
      'Please choose an image file (jpg, png, webp, etc).',
    )
  })
})
