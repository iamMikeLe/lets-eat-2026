import { LogIn, LogOut, Moon, Plus, Sun, Utensils } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { useAuth } from '@/features/auth/useAuth'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'
import {
  applyTheme,
  getPreferredTheme,
  toggleTheme,
  type ThemeMode,
} from '@/shared/theme/theme'

type NavTab = {
  to: string
  label: string
  matchPrefix: string
}

const tabs: NavTab[] = [
  { to: '/recipes', label: 'Recipes', matchPrefix: '/recipes' },
  { to: '/foods', label: 'Foods', matchPrefix: '/foods' },
  { to: '/places', label: 'Places', matchPrefix: '/places' },
]

function isTabActive(pathname: string, matchPrefix: string): boolean {
  return pathname === matchPrefix || pathname.startsWith(`${matchPrefix}/`)
}

type AppHeaderProps = {
  addHref?: string
  addLabel?: string
}

export function AppHeader({ addHref, addLabel = 'Add' }: AppHeaderProps) {
  const { pathname } = useLocation()
  const { isAuthenticated, logout } = useAuth()
  const [theme, setTheme] = useState<ThemeMode>(() => getPreferredTheme())

  function handleToggleTheme() {
    const nextTheme = toggleTheme(theme)
    applyTheme(nextTheme)
    setTheme(nextTheme)
  }

  return (
    <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link to="/recipes" className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Utensils size={18} />
          </span>
          <span className="hidden flex-col leading-tight sm:flex">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Eat with
            </span>
            <span className="text-sm font-semibold tracking-tight">Mike</span>
          </span>
        </Link>

        <nav className="ml-2 hidden items-center gap-1 rounded-full border border-border/60 bg-muted/40 p-1 sm:flex">
          {tabs.map((tab) => {
            const active = isTabActive(pathname, tab.matchPrefix)
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  'inline-flex h-7 items-center justify-center rounded-full px-3 text-xs font-medium transition-colors',
                  active
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </Link>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 w-9 px-0"
            onClick={handleToggleTheme}
            aria-label={
              theme === 'dark'
                ? 'Switch to light theme'
                : 'Switch to dark theme'
            }
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </Button>

          {isAuthenticated && addHref ? (
            <Link
              to={addHref}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90 sm:px-4"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">{addLabel}</span>
            </Link>
          ) : null}

          {isAuthenticated ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 w-9 px-0"
              onClick={logout}
              aria-label="Logout"
            >
              <LogOut size={16} />
            </Button>
          ) : (
            <Link
              to="/auth"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-input px-3 text-sm font-medium hover:bg-muted sm:px-4"
              aria-label="Login"
            >
              <LogIn size={16} />
              <span className="hidden sm:inline">Login</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
