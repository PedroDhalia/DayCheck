import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

interface CardProps extends ComponentProps<'div'> {
  padding?: 'none' | 'md'
}

/** Surface with a 1px border instead of a shadow. */
export function Card({ padding = 'md', className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-surface',
        padding === 'md' && 'p-4 md:p-5',
        className,
      )}
      {...props}
    />
  )
}
