import { screen, waitFor } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect } from 'vitest'

// Waits for the crop editor to measure the photo (Apply is disabled until then), then applies.
export async function applyCrop(user: UserEvent) {
  const apply = await screen.findByRole('button', { name: 'Apply' })
  await waitFor(() => expect(apply).toBeEnabled())
  await user.click(apply)
}
