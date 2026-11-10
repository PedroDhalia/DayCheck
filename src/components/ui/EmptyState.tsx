import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

interface EmptyStateProps {
  title: string
  description?: string
  icon?: LucideIcon
  action?: ReactNode
  /** sm: one subtle line (empty list section). md: centered block. */
  size?: 'sm' | 'md'
  className?: string
}

export function EmptyState({ title, description, icon: Icon, action, size = 'md', className }: EmptyStateProps) {
  if (size === 'sm') {
    return <p className={cn('px-1 py-2 text-subhead text-text-muted', className)}>{title}</p>
  }

  return (
    <div className={cn('flex flex-col items-center px-6 py-10 text-center', className)}>
      {Icon && (
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon size={22} strokeWidth={1.8} aria-hidden />
        </div>
      )}
      <p className="text-body font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-xs text-subhead text-text-secondary">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
