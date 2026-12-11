import { cn } from '@/shared/lib/utils'

import type { MenuLayout } from '../layout'

type LayoutToggleProps = {
  value: MenuLayout
  onChange: (layout: MenuLayout) => void
}

const options: { value: MenuLayout; label: string }[] = [
  { value: 'pictures', label: 'Pictures only' },
  { value: 'descriptions', label: 'With descriptions' },
]

export function LayoutToggle({ value, onChange }: LayoutToggleProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Menu layout"
      className="inline-flex items-center gap-1 rounded-full border border-border bg-muted p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            value === option.value
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
