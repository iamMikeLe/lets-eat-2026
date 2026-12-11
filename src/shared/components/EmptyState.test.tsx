import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChefHat } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'

import { EmptyState } from '@/shared/components/EmptyState'

describe('EmptyState', () => {
  it('shows the title and text without a button when there is no action', () => {
    render(
      <EmptyState
        icon={ChefHat}
        title="No recipes yet"
        text="Log in to add."
      />,
    )

    expect(screen.getByText('No recipes yet')).toBeInTheDocument()
    expect(screen.getByText('Log in to add.')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows the action button and calls it when clicked', async () => {
    const onClick = vi.fn()
    render(
      <EmptyState
        icon={ChefHat}
        title="No recipes yet"
        text="Add the first one."
        action={{ label: 'Add recipe', onClick }}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Add recipe' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
