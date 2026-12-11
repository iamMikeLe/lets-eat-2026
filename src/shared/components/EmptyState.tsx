import { type LucideIcon } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  text: string
  action?: { label: string; onClick: () => void }
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-input bg-card px-6 py-12 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Icon className="h-8 w-8" aria-hidden="true" />
      </span>
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <p className="max-w-sm text-muted-foreground">{text}</p>
      {action && <Button onClick={action.onClick}>{action.label}</Button>}
    </div>
  )
}
