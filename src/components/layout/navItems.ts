import { CalendarDays, ChartColumn, ListChecks, Settings, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  isActive: (pathname: string) => boolean
}

export const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Hoje',
    icon: ListChecks,
    isActive: (p) => p === '/' || p.startsWith('/dia/'),
  },
  {
    to: '/calendario',
    label: 'Calendário',
    icon: CalendarDays,
    isActive: (p) => p.startsWith('/calendario'),
  },
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: ChartColumn,
    isActive: (p) => p.startsWith('/dashboard'),
  },
  {
    to: '/ajustes',
    label: 'Ajustes',
    icon: Settings,
    isActive: (p) => p.startsWith('/ajustes'),
  },
]
