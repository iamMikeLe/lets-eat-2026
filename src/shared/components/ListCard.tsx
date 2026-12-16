import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { cn } from '@/shared/lib/utils'

type ListCardProps = {
  to: string
  title: string
  titleClassName?: string
  media: ReactNode
  actions?: ReactNode
  children?: ReactNode
  className?: string
  bodyClassName?: string
}

// The title link is stretched over the whole card, so the overlay controls can
// sit next to it instead of inside it. The focus ring is drawn on the card.
export function ListCard({
  to,
  title,
  titleClassName,
  media,
  actions,
  children,
  className,
  bodyClassName,
}: ListCardProps) {
  return (
    <li
      className={cn(
        'group relative min-w-0 overflow-hidden [overflow-wrap:anywhere] border border-border bg-card text-card-foreground has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-ring',
        className,
      )}
    >
      {media}

      {actions ? (
        <div className="absolute right-2 top-2 z-10 flex gap-1.5">
          {actions}
        </div>
      ) : null}

      <div className={bodyClassName}>
        <h3 className={titleClassName}>
          <Link
            to={to}
            data-card-link
            className="rounded after:absolute after:inset-0 focus-visible:outline-none"
          >
            {title}
          </Link>
        </h3>
        {children}
      </div>
    </li>
  )
}
