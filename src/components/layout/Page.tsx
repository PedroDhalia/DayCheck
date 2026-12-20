import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from '@/lib/cn'

interface PageProps {
  /** Large iOS-style title. */
  title?: ReactNode
  /** Content to the right of the title (buttons, etc.). */
  actions?: ReactNode
  /** iOS-style back link above the title, for sub-pages. */
  back?: { to: string; label: string }
  /** narrow ≈ 720px (lists), wide ≈ 1024px (dashboard grids). */
  width?: 'narrow' | 'wide'
  children?: ReactNode
}

export function Page({ title, actions, back, width = 'narrow', children }: PageProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 pb-10 md:px-8 md:pt-12',
        back ? 'pt-2' : 'pt-6',
        width === 'narrow' ? 'max-w-[45rem]' : 'max-w-5xl',
      )}
    >
      {back && (
        <Link
          to={back.to}
          className="-ml-2 inline-flex h-11 items-center gap-0.5 rounded-xl pr-3 pl-1 text-body text-primary transition-colors duration-150 hover:bg-primary/8 active:bg-primary/15"
        >
          <ChevronLeft size={22} strokeWidth={2} aria-hidden />
          {back.label}
        </Link>
      )}
      {title && (
        <header className="mb-6 flex items-end justify-between gap-4">
          <h1 className="text-large-title font-bold tracking-tight">{title}</h1>
          {actions}
        </header>
      )}
      {children}
    </div>
  )
}
