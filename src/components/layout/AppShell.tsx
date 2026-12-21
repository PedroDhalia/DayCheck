import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { Toaster } from '@/components/ui/Toaster'
import { useNotificationSync } from '@/hooks/useNotificationSync'
import { useRecurringSync } from '@/hooks/useRecurringSync'
import { NAV_ITEMS } from './navItems'
import { Sidebar } from './Sidebar'
import { TabBar } from './TabBar'

export function AppShell() {
  const { pathname } = useLocation()
  useRecurringSync()
  useNotificationSync()

  // New screen: start at the top, and name the browser tab after it.
  useEffect(() => {
    window.scrollTo(0, 0)
    const item = NAV_ITEMS.find((i) => i.isActive(pathname))
    document.title = item ? `${item.label} · DayCheck` : 'DayCheck'
  }, [pathname])

  return (
    <div className="min-h-dvh">
      <Sidebar />
      <main className="pt-safe pr-(--safe-right) pb-[calc(var(--tabbar-height)+var(--safe-bottom))] pl-(--safe-left) md:pb-0 md:pl-[calc(var(--sidebar-width)+var(--safe-left))]">
        <Outlet />
      </main>
      <TabBar />
      <Toaster />
    </div>
  )
}
