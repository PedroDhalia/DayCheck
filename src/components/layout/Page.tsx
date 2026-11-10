import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface PageProps {
  /** Large iOS-style title. */
  title?: ReactNode
  /** Content to the right of the title (buttons, etc.). */
  actions?: ReactNode
  /** narrow ≈ 720px (lists), wide ≈ 1024px (dashboard grids). */
  width?: 'narrow' | 'wide'
  children?: ReactNode
}

export function Page({ title, actions, width = 'narrow', children }: PageProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 pt-6 pb-10 md:px-8 md:pt-12',
        width === 'narrow' ? 'max-w-[45rem]' : 'max-w-5xl',
      )}
    >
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
