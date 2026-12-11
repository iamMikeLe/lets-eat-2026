import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Badge } from '@/shared/components/ui/badge'

describe('Badge', () => {
  it('exposes the selected state of a selectable badge', async () => {
    const onClick = vi.fn()
    const { rerender } = render(
      <Badge selected={false} onClick={onClick}>
        Vegan
      </Badge>,
    )

    const chip = screen.getByRole('button', { name: 'Vegan' })
    expect(chip).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(chip)
    expect(onClick).toHaveBeenCalledTimes(1)

    rerender(
      <Badge selected onClick={onClick}>
        Vegan
      </Badge>,
    )
    expect(screen.getByRole('button', { name: 'Vegan' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('is plain text, not a button, when it is not selectable', () => {
    render(<Badge>Vegan</Badge>)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('Vegan')).toBeInTheDocument()
  })
})
