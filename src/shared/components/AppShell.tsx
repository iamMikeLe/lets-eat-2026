import { Outlet } from 'react-router-dom'

import { AppHeader } from '@/shared/components/AppHeader'
import { AppNavBottom } from '@/shared/components/AppNav'

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-secondary/40 via-background to-background">
      <AppHeader />
      <div className="flex-1 pb-24 sm:pb-0">
        <Outlet />
      </div>
      <AppNavBottom />
    </div>
  )
}
