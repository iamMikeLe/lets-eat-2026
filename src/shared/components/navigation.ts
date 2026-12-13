import { BookOpen, MapPin, ScrollText, UtensilsCrossed } from 'lucide-react'
import type { ComponentType } from 'react'
import { useLocation } from 'react-router-dom'

import { useAuth } from '@/features/auth/useAuth'

type NavTab = {
  to: string
  label: string
  Icon: ComponentType<{ size?: number }>
}

export const navigationTabs: NavTab[] = [
  { to: '/recipes', label: 'Recipes', Icon: BookOpen },
  { to: '/foods', label: 'Foods', Icon: UtensilsCrossed },
  { to: '/places', label: 'Places', Icon: MapPin },
  { to: '/menu', label: 'Menu', Icon: ScrollText },
]

type AddTarget = {
  href: string
  label: string
}

const addTargets: Record<string, AddTarget> = {
  '/recipes': { href: '/recipes/new', label: 'Add recipe' },
  '/places': { href: '/places/new', label: 'Add place' },
}

export function isTabActive(pathname: string, tabPath: string): boolean {
  return pathname === tabPath || pathname.startsWith(`${tabPath}/`)
}

function isFormPath(pathname: string): boolean {
  return pathname.endsWith('/new') || pathname.endsWith('/edit')
}

// The Add target follows the active section; guests, foods and forms get none.
export function useAddTarget(): AddTarget | null {
  const { pathname } = useLocation()
  const { isAuthenticated } = useAuth()

  if (!isAuthenticated || isFormPath(pathname)) return null

  const section = Object.keys(addTargets).find((path) =>
    isTabActive(pathname, path),
  )
  return section ? addTargets[section] : null
}
