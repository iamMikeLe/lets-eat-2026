import { Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

import {
  isTabActive,
  navigationTabs,
  useAddTarget,
} from '@/shared/components/navigation'
import { cn } from '@/shared/lib/utils'

export function AppNavBottom() {
  const { pathname } = useLocation()
  const addTarget = useAddTarget()

  return (
    <nav
      aria-label="Primary mobile"
      className="fixed bottom-0 left-0 right-0 z-20 border-t border-border/60 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
    >
      <div
        className={cn(
          'mx-auto grid max-w-5xl gap-1 px-3 py-2',
          addTarget ? 'grid-cols-5' : 'grid-cols-4',
        )}
      >
        {navigationTabs.map(({ to, label, Icon }) => {
          const active = isTabActive(pathname, to)
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex h-12 flex-col items-center justify-center gap-0.5 rounded-md text-xs transition-colors',
                active
                  ? 'bg-primary/10 font-semibold text-foreground'
                  : 'font-medium text-muted-foreground hover:text-foreground',
              )}
            >
              <span className={active ? 'text-primary' : undefined}>
                <Icon size={18} />
              </span>
              <span>{label}</span>
            </Link>
          )
        })}
        {addTarget ? (
          <Link
            to={addTarget.href}
            aria-label={addTarget.label}
            className="inline-flex h-12 flex-col items-center justify-center gap-0.5 rounded-md bg-primary text-xs font-medium text-primary-foreground shadow-sm"
          >
            <Plus size={18} />
            <span>Add</span>
          </Link>
        ) : null}
      </div>
    </nav>
  )
}
