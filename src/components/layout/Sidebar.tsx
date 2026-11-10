import { Link, useLocation } from 'react-router'
import { cn } from '@/lib/cn'
import { NAV_ITEMS } from './navItems'

/** Left sidebar — desktop only (≥ 768px). */
export function Sidebar() {
  const { pathname } = useLocation()

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[calc(var(--sidebar-width)+var(--safe-left))] flex-col border-r border-border bg-surface/60 pt-10 pr-3 pb-6 pl-[calc(var(--safe-left)+0.75rem)] md:flex">
      <div className="mb-8 flex items-center gap-2.5 px-3">
        <img src="/favicon.svg" alt="" className="size-7" />
        <span className="text-title font-bold tracking-tight">DayCheck</span>
      </div>

      <nav aria-label="Navegação principal">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, isActive }) => {
            const active = isActive(pathname)
            return (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-11 items-center gap-3 rounded-xl px-3 text-callout font-medium transition-colors duration-150',
                    active
                      ? 'bg-primary/10 text-primary-strong'
                      : 'text-text-secondary hover:bg-text/5 hover:text-text',
                  )}
                >
                  <Icon size={20} strokeWidth={active ? 2.1 : 1.8} aria-hidden />
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </aside>
  )
}
