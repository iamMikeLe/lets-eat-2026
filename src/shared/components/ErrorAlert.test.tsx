import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ErrorAlert } from '@/shared/components/ErrorAlert'

describe('ErrorAlert', () => {
  it('shows the message in an alert and retries when asked', async () => {
    const onRetry = vi.fn()
    render(
      <ErrorAlert
        title="We couldn't fetch the foods"
        text="Check your connection and try again."
        onRetry={onRetry}
      />,
    )

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent("We couldn't fetch the foods")
    expect(alert).toHaveTextContent('Check your connection and try again.')

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
