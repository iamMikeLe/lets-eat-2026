import { BookOpen, MapPin, UtensilsCrossed } from 'lucide-react'
import type { ComponentType } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { cn } from '@/shared/lib/utils'

type NavTab = {
  to: string
  label: string
  matchPrefix: string
  Icon: ComponentType<{ size?: number }>
}

const tabs: NavTab[] = [
  { to: '/recipes', label: 'Recipes', matchPrefix: '/recipes', Icon: BookOpen },
  {
    to: '/foods',
    label: 'Foods',
    matchPrefix: '/foods',
    Icon: UtensilsCrossed,
  },
  { to: '/places', label: 'Places', matchPrefix: '/places', Icon: MapPin },
]

function isActive(pathname: string, matchPrefix: string): boolean {
  return pathname === matchPrefix || pathname.startsWith(`${matchPrefix}/`)
}

export function AppNavBottom() {
  const { pathname } = useLocation()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-border/60 bg-background/90 backdrop-blur-md sm:hidden">
      <div className="mx-auto grid max-w-5xl grid-cols-3 gap-1 px-3 py-2">
        {tabs.map((tab) => {
          const active = isActive(pathname, tab.matchPrefix)
          const { Icon } = tab
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={cn(
                'inline-flex h-12 flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-medium transition-colors',
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
