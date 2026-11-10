import { Link, useLocation } from 'react-router'
import { cn } from '@/lib/cn'
import { NAV_ITEMS } from './navItems'

/** Bottom tab bar — mobile only (< 768px). */
export function TabBar() {
  const { pathname } = useLocation()

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/90 pb-safe backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex h-(--tabbar-height) max-w-lg px-(--safe-left)">
        {NAV_ITEMS.map(({ to, label, icon: Icon, isActive }) => {
          const active = isActive(pathname)
          return (
            <li key={to} className="flex-1">
              <Link
                to={to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-full flex-col items-center justify-center gap-0.5 text-caption font-medium transition-colors duration-150',
                  active ? 'text-primary' : 'text-text-muted',
                )}
              >
                <Icon size={24} strokeWidth={active ? 2.1 : 1.7} aria-hidden />
                <span>{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
