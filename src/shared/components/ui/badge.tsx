import { type ButtonHTMLAttributes, type ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'

const baseClasses =
  'inline-flex min-h-7 max-w-full items-center rounded-full border border-input px-3 py-1 text-xs font-semibold [overflow-wrap:anywhere]'

type BadgeProps = {
  children: ReactNode
  className?: string
} & (
  | { selected?: undefined; onClick?: undefined }
  /** A toggle button: `selected` is required whenever `onClick` is given. */
  | {
      selected: boolean
      onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick']
    }
)

export function Badge({ children, className, selected, onClick }: BadgeProps) {
  if (selected === undefined) {
    return <span className={cn(baseClasses, className)}>{children}</span>
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        baseClasses,
        'min-h-11 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        selected
          ? 'border-transparent bg-primary text-primary-foreground'
          : 'bg-background text-foreground hover:bg-muted',
        className,
      )}
    >
      {children}
    </button>
  )
}
