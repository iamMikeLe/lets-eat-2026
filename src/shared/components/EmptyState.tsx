import { type LucideIcon } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  text: string
  action?: { label: string; onClick: () => void }
  tone?: 'neutral' | 'error'
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  tone = 'neutral',
}: EmptyStateProps) {
  const isError = tone === 'error'

  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-lg border px-6 py-12 text-center',
        isError
          ? 'border-destructive/40 bg-destructive/10'
          : 'border-dashed border-input bg-card',
      )}
    >
      <span
        className={cn(
          'flex h-16 w-16 items-center justify-center rounded-full',
          isError
            ? 'bg-destructive/15 text-destructive'
            : 'bg-accent text-accent-foreground',
        )}
      >
        <Icon className="h-8 w-8" aria-hidden="true" />
      </span>
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <p className="max-w-sm text-muted-foreground">{text}</p>
      {action && <Button onClick={action.onClick}>{action.label}</Button>}
    </div>
  )
}
