import { Link, useLocation } from 'react-router-dom'

type NavTab = {
  to: string
  label: string
  matchPrefix: string
}

const tabs: NavTab[] = [
  { to: '/recipes', label: 'Recipes', matchPrefix: '/recipes' },
  { to: '/places', label: 'Places', matchPrefix: '/places' },
]

function isActive(pathname: string, matchPrefix: string): boolean {
  return pathname === matchPrefix || pathname.startsWith(`${matchPrefix}/`)
}

export function AppNavTabs() {
  const { pathname } = useLocation()

  return (
    <div className="mx-auto hidden w-full max-w-5xl items-center gap-2 px-4 pb-3 sm:flex sm:px-6">
      {tabs.map((tab) => {
        const active = isActive(pathname, tab.matchPrefix)
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={
              active
                ? 'inline-flex h-8 items-center justify-center rounded-md bg-muted px-3 text-xs font-medium'
                : 'inline-flex h-8 items-center justify-center rounded-md border border-input px-3 text-xs font-medium text-muted-foreground'
            }
          >
            {tab.label}
          </Link>
        )
      })}
    </div>
  )
}

export function AppNavBottom() {
  const { pathname } = useLocation()

  return (
    <nav className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur sm:hidden">
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-2 px-4 py-2">
        {tabs.map((tab) => {
          const active = isActive(pathname, tab.matchPrefix)
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={
                active
                  ? 'inline-flex h-10 items-center justify-center rounded-md bg-muted text-sm font-medium'
                  : 'inline-flex h-10 items-center justify-center rounded-md border border-input text-sm font-medium text-muted-foreground'
              }
            >
              {tab.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
