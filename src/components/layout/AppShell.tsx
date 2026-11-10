import { Outlet } from 'react-router'
import { Toaster } from '@/components/ui/Toaster'
import { Sidebar } from './Sidebar'
import { TabBar } from './TabBar'

export function AppShell() {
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
