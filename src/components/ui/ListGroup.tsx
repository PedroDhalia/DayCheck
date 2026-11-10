import type { ReactNode } from 'react'
import { ChevronRight, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

interface ListGroupProps {
  title?: string
  /** Small note under the group. */
  footer?: ReactNode
  children: ReactNode
}

/** iOS Settings-style grouped list. */
export function ListGroup({ title, footer, children }: ListGroupProps) {
  return (
    <section>
      {title && (
        <h2 className="mb-2 px-4 text-footnote font-semibold tracking-wider text-text-secondary uppercase">
          {title}
        </h2>
      )}
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        {children}
      </ul>
      {footer && <p className="mt-2 px-4 text-footnote text-text-muted">{footer}</p>}
    </section>
  )
}

interface ListRowProps {
  label: ReactNode
  icon?: LucideIcon
  /** Custom element before the label (e.g. a color dot). */
  leading?: ReactNode
  /** Secondary text on the right. */
  detail?: ReactNode
  tone?: 'default' | 'primary' | 'danger'
  chevron?: boolean
  onClick?: () => void
}

export function ListRow({ label, icon: Icon, leading, detail, tone = 'default', chevron, onClick }: ListRowProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left transition-colors duration-150 hover:bg-background/70 active:bg-border/40',
          tone === 'danger' ? 'text-danger' : tone === 'primary' ? 'text-primary' : 'text-text',
        )}
      >
        {Icon && (
          <Icon
            size={19}
            strokeWidth={1.9}
            aria-hidden
            className={cn('shrink-0', tone === 'default' && 'text-text-secondary')}
          />
        )}
        {leading}
        <span className="min-w-0 flex-1 truncate text-body">{label}</span>
        {detail != null && <span className="shrink-0 text-subhead text-text-muted tabular-nums">{detail}</span>}
        {chevron && <ChevronRight size={18} className="-mr-1 shrink-0 text-text-muted" aria-hidden />}
      </button>
    </li>
  )
}
